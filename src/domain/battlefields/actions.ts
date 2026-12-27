'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import {
  assertOwned,
  ensureTemplateWorldFor,
  managerFor,
  run,
  type BattlefieldResult,
} from '@/domain/battlefields/dispatch'
import {
  battlefieldIdSchema,
  createBattlefieldSchema,
  renameBattlefieldSchema,
  setVisibilitySchema,
} from '@/domain/battlefields/commands'
import { searchPublicBattlefields } from '@/domain/battlefields/queries'
import type { BattlefieldVisibility } from '@/domain/battlefields/events'
import { copyWorld, countBlocks, MAX_COPY_BLOCKS } from '@/domain/lounge/copy'
import { requireFeature, requireTenant } from '@/lib/tenant'

/**
 * Battlefield lifecycle.
 *
 * The authorization split here is worth reading before changing anything. The
 * decider enforces what *this stream* can see - it exists, it is not archived,
 * the change is not a no-op. It cannot enforce who you are, because the roster
 * lives on the tenant's stream and a decider that read another aggregate would
 * not be a decider.
 *
 * So two checks that the decider cannot make happen here instead:
 *
 *   1. **Role.** Creating and retiring an arena is an owner/admin call, the
 *      same pair that can flip the lounge's mode.
 *   2. **Ownership.** The battlefield's `tenant_id` must be the space the
 *      caller is acting in. Without it, a member of one workspace could rename
 *      another's arena by guessing its id - the command would reach a stream
 *      the decider is perfectly happy to write to.
 *
 * `executeCommand` is called with the *caller's* tenant id, so RLS on the
 * events table would stop a cross-tenant write anyway. The check above is what
 * turns that from an opaque database error into an answer.
 */

/*
 * The cookie door. The gates, `run` and the template laying live in
 * `dispatch.ts`, which the phone's routes call with a bearer context; these
 * resolve the space from the session, refuse one without battles the way
 * every page does, and hand over. No `export type { BattlefieldResult }` -
 * a 'use server' file that re-exports throws on load in production (see
 * src/lib/use-server-exports.test.ts).
 */
async function guard(slug: string) {
  const context = await requireTenant(slug)
  requireFeature(context, 'battle')
  return managerFor(context)
}

/** The space's standing copy of a catalogue template - see `ensureTemplateWorldFor`. */
export async function ensureTemplateWorld(slug: string, templateId: string): Promise<BattlefieldResult> {
  const context = await requireTenant(slug)
  requireFeature(context, 'battle')
  return ensureTemplateWorldFor(context, templateId)
}

export async function createBattlefield(
  slug: string,
  name: string,
  visibility: BattlefieldVisibility = 'space',
): Promise<BattlefieldResult> {
  const parsed = createBattlefieldSchema.safeParse({ name, visibility })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid name' }
  }

  const guarded = await guard(slug)
  if (!guarded.ok) return guarded

  // Minted here rather than derived, because there is nothing to derive it
  // from: two arenas in one space can share a name, and should be able to.
  const worldId = randomUUID()

  return run(guarded, worldId, {
    type: 'CreateBattlefield',
    actorId: guarded.userId,
    name: parsed.data.name,
    visibility: parsed.data.visibility,
  })
}

/**
 * Save a world, as it stands, as a named arena.
 *
 * This is the path most arenas will actually be made by: people build in the
 * lounge together because that is where everyone already is, and then want to
 * keep what they made and fight on it. Building in an empty battlefield editor
 * is the other way round, and a lonelier one. A room saves the same way, for
 * the same reason - see the note on `sourceWorldId`.
 *
 * A copy, not a link - see the note at the top of domain/lounge/copy.ts. The
 * source carries on being what it was, and can be cleared or rebuilt without
 * touching the arena that was saved from it.
 */
export async function saveWorldAsArena(
  slug: string,
  name: string,
  visibility: BattlefieldVisibility = 'space',
  /** Omitted means the workspace's own lounge. A room passes its id. */
  sourceWorldId?: string,
): Promise<BattlefieldResult> {
  const parsed = createBattlefieldSchema.safeParse({ name, visibility })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid name' }
  }

  const guarded = await guard(slug)
  if (!guarded.ok) return guarded

  const { supabase, tenantId, userId } = guarded

  // The lounge's world id is the tenant's own id.
  const from = sourceWorldId ?? tenantId
  const size = await countBlocks(supabase, tenantId, from)
  if (size === 0) {
    return {
      ok: false,
      error: `There is nothing in ${sourceWorldId ? 'this room' : 'the lounge'} to save yet`,
    }
  }
  if (size > MAX_COPY_BLOCKS) {
    return {
      ok: false,
      error: `That is ${size.toLocaleString()} blocks — too much to copy in one go`,
    }
  }

  const worldId = randomUUID()

  const created = await run(guarded, worldId, {
    type: 'CreateBattlefield',
    actorId: userId,
    name: parsed.data.name,
    visibility: parsed.data.visibility,
  })
  if (!created.ok) return created

  try {
    await copyWorld(supabase, tenantId, userId, from, worldId)
  } catch (error) {
    // The arena exists but is empty. Left in place rather than unwound: an
    // empty arena is visible and retirable, whereas a half-copied one that
    // deleted itself would leave somebody wondering where their save went.
    return {
      ok: false,
      error: `The arena was created but copying stopped: ${
        error instanceof Error ? error.message : 'unknown error'
      }`,
    }
  }

  revalidatePath(`/t/${slug}/battle/battlefields`)
  return { ok: true, worldId }
}


/** One published arena, as the match-setup search shows it. */
export interface PublishedWorld {
  worldId: string
  name: string
  /** Null when the arena is public but the space that built it is not readable. */
  spaceName: string | null
}

/**
 * Published arenas from other spaces, matched by name.
 *
 * The discovery half of picking where to fight. It exists as an action rather
 * than as page data because the results change as somebody types, and shipping
 * every public arena on the platform to the lobby on first paint to filter it
 * client-side is the wrong shape - the corpus grows with the platform, and the
 * useful answer is almost always the first few.
 *
 * Read-only and role-free: anybody who may set up a match may look for
 * somewhere to hold it. The visibility rule is in the query - only `public`,
 * only unarchived, never this space's own (they are already listed above the
 * search).
 */
export async function findPublishedWorlds(
  slug: string,
  search: string,
): Promise<
  { ok: true; worlds: PublishedWorld[] } | { ok: false; error: string }
> {
  const context = await requireTenant(slug)
  requireFeature(context, 'battle')

  const found = await searchPublicBattlefields(
    context.supabase,
    context.tenant.id,
    search,
    // A short list on purpose: this drops into a menu under a search box, and
    // forty results in a menu is a list nobody reads to the end of.
    12,
  )

  return {
    ok: true,
    worlds: found.map((world) => ({
      worldId: world.worldId,
      name: world.name,
      spaceName: world.spaceName,
    })),
  }
}

export async function renameBattlefield(
  slug: string,
  worldId: string,
  name: string,
): Promise<BattlefieldResult> {
  const parsed = renameBattlefieldSchema.safeParse({ worldId, name })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid name' }
  }

  const guarded = await guard(slug)
  if (!guarded.ok) return guarded

  const denied = await assertOwned(guarded.supabase, guarded.tenantId, parsed.data.worldId)
  if (denied) return { ok: false, error: denied }

  return run(guarded, parsed.data.worldId, {
    type: 'RenameBattlefield',
    actorId: guarded.userId,
    name: parsed.data.name,
  })
}

export async function setBattlefieldVisibility(
  slug: string,
  worldId: string,
  visibility: BattlefieldVisibility,
): Promise<BattlefieldResult> {
  const parsed = setVisibilitySchema.safeParse({ worldId, visibility })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid visibility' }
  }

  const guarded = await guard(slug)
  if (!guarded.ok) return guarded

  const denied = await assertOwned(guarded.supabase, guarded.tenantId, parsed.data.worldId)
  if (denied) return { ok: false, error: denied }

  return run(guarded, parsed.data.worldId, {
    type: 'SetBattlefieldVisibility',
    actorId: guarded.userId,
    visibility: parsed.data.visibility,
  })
}

export async function archiveBattlefield(
  slug: string,
  worldId: string,
): Promise<BattlefieldResult> {
  const parsed = battlefieldIdSchema.safeParse({ worldId })
  if (!parsed.success) {
    return { ok: false, error: 'Invalid battlefield' }
  }

  const guarded = await guard(slug)
  if (!guarded.ok) return guarded

  const denied = await assertOwned(guarded.supabase, guarded.tenantId, parsed.data.worldId)
  if (denied) return { ok: false, error: denied }

  return run(guarded, parsed.data.worldId, {
    type: 'ArchiveBattlefield',
    actorId: guarded.userId,
  })
}
