import 'server-only'
import { copyWorld, countBlocks, MAX_COPY_BLOCKS } from '@/domain/lounge/copy'
import { loungeGoalsProjection } from '@/domain/lounge/goal-projection'
import { loungeProjection } from '@/domain/lounge/projection'
import { resolveWorld } from '@/domain/lounge/world-access'
import { ConcurrencyError, DomainError } from '@/es/errors'
import { runProjection } from '@/es/projection'
import { type TenantContext, writeBlockedReason } from '@/lib/tenant'

export type LoadArenaResult = { ok: true; applied: number } | { ok: false; error: string }

/**
 * Replace a world with one of this space's own saved worlds (arenas) - the
 * web's `loadArenaInto` (the builder's Worlds tab) and the phone's world
 * loader both come through here, on a context the caller resolved.
 *
 * Needs the space's `battle` feature (arenas are that feature's surface), an
 * owner or admin, and a writable space. `targetWorldId` undefined is the
 * lounge. Both ids are proven this tenant's own before anything is written.
 */
export async function loadArenaFor(
  context: TenantContext,
  arenaWorldId: string,
  targetWorldId: string | undefined,
): Promise<LoadArenaResult> {
  if (!context.features.battle) return { ok: false, error: 'This space has no saved worlds' }

  const blocked = writeBlockedReason(context)
  if (blocked) return { ok: false, error: blocked }

  const { supabase, tenant, user } = context

  // Owner or admin, the same pair that may rebuild it from a template - see the
  // note in `prepare`. Replacing a world with a saved arena and replacing it
  // with a fresh pitch are the same act with a different payload, and they
  // should not answer to different roles.
  if (tenant.role !== 'owner' && tenant.role !== 'admin') {
    return {
      ok: false,
      error: `Only an owner or admin can replace ${targetWorldId ? 'this room' : 'the lounge'}`,
    }
  }

  // Must be one of this space's own arenas. A public one from elsewhere is
  // somebody else's world; copying it in would make a silent duplicate of it
  // under this tenant, outside the reach of its owner's bans and edits.
  const arena = await resolveWorld(supabase, tenant.id, arenaWorldId)
  if (!arena.ok) return arena

  // And the destination has to be proven the same way, not merely trusted
  // because it arrived as `targetWorldId` - this is a public endpoint, and an
  // unresolved id could name a stream belonging to another tenant entirely.
  // See the note at the top of ./world-access.ts.
  const target = await resolveWorld(supabase, tenant.id, targetWorldId)
  if (!target.ok) return target

  /*
   * The read model first. `copyWorld` and `countBlocks` read the arena out of
   * the projected blocks, and an arena written a moment ago - a community world
   * the phone has just stood up in this space so it can be loaded here - is
   * events the projection has not reached yet. Read before it, the copy saw an
   * empty world, copied nothing and cleared the target anyway.
   */
  await runProjection(supabase, loungeProjection, tenant.id)

  const size = await countBlocks(supabase, tenant.id, arena.worldId)
  if (size > MAX_COPY_BLOCKS) {
    return {
      ok: false,
      error: `That arena is ${size.toLocaleString()} blocks — too much to copy in one go`,
    }
  }

  try {
    const { applied } = await copyWorld(
      supabase,
      tenant.id,
      user.id,
      arena.worldId,
      target.worldId,
    )
    await runProjection(supabase, loungeProjection, tenant.id)
    // The goals came along with the world - see copyGoals - and they render on
    // the very next load only if their projection has caught up too.
    await runProjection(supabase, loungeGoalsProjection, tenant.id)
    return { ok: true, applied }
  } catch (error) {
    if (error instanceof DomainError) return { ok: false, error: error.message }
    if (error instanceof ConcurrencyError) {
      return { ok: false, error: 'Someone was building while the arena was loading. Try again.' }
    }
    throw error
  }
}
