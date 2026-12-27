import 'server-only'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { battlefieldDecider } from '@/domain/battlefields/aggregate'
import { type BattlefieldCommand, createBattlefieldSchema } from '@/domain/battlefields/commands'
import { battlefieldsProjection } from '@/domain/battlefields/projection'
import { templateWorldId } from '@/domain/battlefields/template-worlds'
import { layTemplate } from '@/domain/lounge/lay-template'
import { findTemplate } from '@/domain/lounge/templates'
import { executeCommand } from '@/es/command'
import { ConcurrencyError, DomainError } from '@/es/errors'
import { runProjection } from '@/es/projection'
import type { Client } from '@/es/store'
import { hasRole, type TenantContext, writeBlockedReason } from '@/lib/tenant'

/*
 * ---------------------------------------------------------------------------
 * Two doors, one copy
 * ---------------------------------------------------------------------------
 * The gates and the template laying, lifted out of `actions.ts` the way
 * `battle/dispatch.ts` and `lounge/goal-dispatch.ts` were: the web's server
 * actions resolve a context from the cookie and the phone's routes under
 * /api/m/v1 resolve one from a bearer token, and both then run these. Every
 * function takes a resolved `TenantContext`; the caller has already asked
 * `requireFeature(context, 'battle')`, because only the caller knows whether
 * its refusal is a 404 page or a 404 status. The two gates themselves -
 * management, ownership - are described at the top of `actions.ts`.
 */

export type BattlefieldResult =
  | { ok: true; worldId: string }
  | { ok: false; error: string }

export function toResult(error: unknown): BattlefieldResult {
  if (error instanceof DomainError) return { ok: false, error: error.message }
  if (error instanceof ConcurrencyError) {
    return { ok: false, error: 'That battlefield changed elsewhere. Try again.' }
  }
  throw error
}

/**
 * Shared guard: membership, the flag, billing, and role.
 *
 * Returns the pieces every action below needs, or the reason it may not run.
 */
export type Guarded =
  | { ok: false; error: string }
  | { ok: true; supabase: Client; tenantId: string; userId: string; slug: string }

export function managerFor(context: TenantContext): Guarded {
  const guarded = memberFor(context)
  if (!guarded.ok) return guarded

  // Hiding the button hides nothing - a Server Action is a public endpoint.
  if (!guarded.canManage) {
    return { ok: false, error: 'Only an owner or admin can manage battlefields' }
  }

  return guarded
}

/**
 * The same guard without the role check: membership, the flag, and billing.
 *
 * Everything in this file except `ensureTemplateWorld` needs the role too - an
 * arena is a thing somebody made, and unmaking or renaming other people's work
 * is an owner/admin call. The one exception is standing up a *catalogue*
 * template, where there is nothing to abuse: the name, the contents and the id
 * are all fixed by the code (see domain/lounge/templates.ts and
 * ./template-worlds.ts), so the most an ordinary member can do with it is cause
 * their space's one standard pitch to exist. Making that owner-only would mean
 * a member could not start a football match until an owner had been through the
 * battlefields page first, which is the opposite of it being the default.
 */
export function memberFor(
  context: TenantContext,
): Extract<Guarded, { ok: false }> | (Extract<Guarded, { ok: true }> & { canManage: boolean }) {

  const blocked = writeBlockedReason(context)
  if (blocked) return { ok: false, error: blocked }

  return {
    ok: true,
    supabase: context.supabase,
    tenantId: context.tenant.id,
    userId: context.user.id,
    slug: context.tenant.slug,
    canManage: hasRole(context, ['owner', 'admin']),
  }
}

/** Prove this arena belongs to the space the caller is acting in. */
export async function assertOwned(
  supabase: Client,
  tenantId: string,
  worldId: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from('battlefields_read_model')
    .select('tenant_id')
    .eq('world_id', worldId)
    .maybeSingle()

  if (error) throw new Error(`Failed to check battlefield: ${error.message}`)
  // Same answer for "does not exist" and "belongs to someone else", for the
  // reason requireRole gives in the tenant aggregate: the second is information.
  if (!data || data.tenant_id !== tenantId) return 'Battlefield not found'
  return null
}

export async function run(
  guarded: Extract<Guarded, { ok: true }>,
  worldId: string,
  command: BattlefieldCommand,
): Promise<BattlefieldResult> {
  const { supabase, tenantId, slug } = guarded

  try {
    await executeCommand({
      supabase,
      decider: battlefieldDecider,
      tenantId,
      // The battlefield's stream id is its world id.
      streamId: worldId,
      command,
      metadata: { actorId: guarded.userId },
    })
  } catch (error) {
    return toResult(error)
  }

  await runProjection(supabase, battlefieldsProjection, tenantId)
  revalidatePath(`/t/${slug}/battle/battlefields`)
  return { ok: true, worldId }
}

/**
 * The space's standing copy of a catalogue template, laid if it is not there.
 *
 * This is what makes "the pitch" a place rather than a button. A match has to
 * be fought on a battlefield row - `createBattle` checks for one - so before
 * this existed the only way to play football was for somebody to first build an
 * arena, then lay a pitch into it, then remember to pick it. Now the lobby
 * offers the pitch outright and this stands it up the first time anybody
 * accepts.
 *
 * Lazy rather than seeded at signup, deliberately: laying a pitch is a couple
 * of thousand block events, and doing that for every space that will never
 * play football is a lot of log for nothing. The cost lands once, on the first
 * person who asks for it, behind a button that already says it is working.
 *
 * Idempotent in both halves. The id is derived, so a second call finds the row
 * and returns early; and if the row exists but the world was emptied, this
 * leaves it alone - somebody who cleared their pitch on purpose should not have
 * it grow back.
 */
export async function ensureTemplateWorldFor(
  context: TenantContext,
  templateId: string,
): Promise<BattlefieldResult> {
  const template = findTemplate(templateId)
  if (!template) return { ok: false, error: 'No such world template' }

  const guarded = memberFor(context)
  if (!guarded.ok) return guarded

  const { supabase, tenantId } = guarded
  const worldId = templateWorldId(tenantId, template.id)

  const { data: existing, error } = await supabase
    .from('battlefields_read_model')
    .select('world_id, archived')
    .eq('world_id', worldId)
    .maybeSingle()

  if (error) throw new Error(`Failed to check the template world: ${error.message}`)

  // Already standing, and not retired. Retired is treated as absent: the
  // decider will refuse to re-create the stream, so say so rather than
  // pretending it worked.
  if (existing && !existing.archived) return { ok: true, worldId }
  if (existing?.archived) {
    return { ok: false, error: `“${template.name}” was retired — un-retire it to use it` }
  }

  /**
   * Any member, including the first one ever to ask.
   *
   * This used to refuse a member here and tell them to fetch an owner, which
   * made the pitch the default only for spaces whose owner had happened to
   * press the button first - the opposite of what `guardMember` above exists
   * for. The refusal was there because the block-laying half went through
   * `applyWorldTemplate`, which is owner-or-admin because it *replaces* a world
   * somebody is standing in.
   *
   * That rule does not apply to what happens below. The world is one this call
   * created empty three lines ago, at an id derived from the tenant and the
   * template, with a name and contents fixed by the catalogue. There is nothing
   * in it to destroy and nothing about it to choose, so laying it is not a
   * moderator's act - which is why it now calls `layTemplate` directly rather
   * than going through the action that guards the destructive case.
   */

  const created = await run(guarded, worldId, {
    type: 'CreateBattlefield',
    actorId: guarded.userId,
    name: template.name,
    // Private to the space that laid it. Every space gets its own copy, so
    // there is nothing here for anybody else to discover - and opening it is a
    // deliberate act from the battlefields page.
    visibility: 'space',
  })
  if (!created.ok) return created

  // Lay it. Failing here leaves an empty arena rather than unwinding, for the
  // reason `saveWorldAsArena` gives above: an empty arena is visible and can
  // be rebuilt, whereas one that deleted itself is a mystery.
  try {
    await layTemplate(supabase, tenantId, worldId, guarded.userId, template)
  } catch (error) {
    return toResult(error)
  }

  return { ok: true, worldId }
}


/**
 * A new world of the space's own, empty or laid from a catalogue template.
 *
 * The phone's world tool. Unlike `ensureTemplateWorldFor`, which keeps one
 * standing copy per template at a derived id so "the pitch" is a place, this
 * makes a *new* world every time - a fresh id, the name somebody typed - so a
 * space can have two pitches, or a race course it is about to rebuild. It
 * shows up with the space's other battlefields, in the match wizard's "yours".
 *
 * Owner or admin, as `createBattlefield` is: a world is the space's, not the
 * caller's. Laying goes straight through `layTemplate` for the reason
 * `ensureTemplateWorldFor` gives - the world was created empty a line ago,
 * so there is nothing in it to destroy. Failing to lay leaves an empty world
 * rather than unwinding, which is visible and can be rebuilt.
 */
export async function createWorldFor(
  context: TenantContext,
  name: string,
  templateId: string | null,
): Promise<BattlefieldResult> {
  const parsed = createBattlefieldSchema.safeParse({ name, visibility: 'space' })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid name' }
  }

  const template = templateId ? findTemplate(templateId) : null
  if (templateId && !template) return { ok: false, error: 'No such world template' }

  const guarded = managerFor(context)
  if (!guarded.ok) return guarded

  const worldId = randomUUID()
  const created = await run(guarded, worldId, {
    type: 'CreateBattlefield',
    actorId: guarded.userId,
    name: parsed.data.name,
    visibility: 'space',
  })
  if (!created.ok || !template) return created

  try {
    await layTemplate(guarded.supabase, guarded.tenantId, worldId, guarded.userId, template)
  } catch (error) {
    return toResult(error)
  }
  return { ok: true, worldId }
}
