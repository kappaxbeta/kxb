import 'server-only'

import { revalidatePath } from 'next/cache'
import { magazineDecider } from '@/domain/magazine/aggregate'
import { takeInSchema, xpRefSchema } from '@/domain/magazine/commands'
import { magazineStreamId } from '@/domain/magazine/events'
import { magazineProjection } from '@/domain/magazine/projection'
import { resolveForMagazine } from '@/domain/magazine/shelf'
import { executeCommand } from '@/es/command'
import { ConcurrencyError, DomainError } from '@/es/errors'
import { runProjection } from '@/es/projection'
import { type TenantContext, writeBlockedReason, xpOpen } from '@/lib/tenant'

/**
 * Taking a level in and putting it back, for both doors.
 *
 * Lifted out of `actions.ts` the way `battle/dispatch.ts` was: the web's server
 * actions resolve the space from a cookie and the phone's arcade route from a
 * bearer token, and both then run these - so which levels a space may shelve,
 * and that only a member may do it, is decided once. Every function takes a
 * resolved `TenantContext` and asks the write gate itself.
 */

export type MagazineResult = { ok: true } | { ok: false; error: string }

export function toMagazineResult(error: unknown): MagazineResult {
  if (error instanceof DomainError) return { ok: false, error: error.message }
  if (error instanceof ConcurrencyError) {
    return { ok: false, error: 'The magazine changed elsewhere. Try again.' }
  }
  throw error
}

/**
 * Guests may read the shelf and may not change it.
 *
 * `writeBlockedReason` without `guestsAllowed`, which is the default and is the
 * right one here. A guest is somebody on a link, and what they can do is look
 * around and join a match; deciding what this space collects is the space's own
 * business. Note this is *not* an admin-only action - any member may add to it,
 * because a shelf everybody plays from and only an owner may fill is a shelf
 * that stays empty.
 */
export async function takeInXpFor(context: TenantContext, xpRef: string): Promise<MagazineResult> {
  const reference = xpRefSchema.safeParse(xpRef)
  if (!reference.success) {
    return { ok: false, error: reference.error.issues[0]?.message ?? 'That is not an XP' }
  }

  const blocked = writeBlockedReason(context)
  if (blocked) return { ok: false, error: blocked }

  const { supabase, tenant, user } = context

  if (!xpOpen(context)) {
    return { ok: false, error: 'XP is not switched on for this space' }
  }

  /**
   * Resolved, rather than taken from the caller.
   *
   * The header above says `xpRef` is "validated as a shape here and resolved as
   * a *thing* in the action", and this is that half - it was written before
   * there was a surface to call it from. `pinXp` makes the same call for the
   * same two reasons, and both matter more here because a magazine row is
   * *shared*: everybody in the space reads this list.
   *
   * The reference has to be one this space may actually play, or a member could
   * shelve a private draft belonging to another space - a row nobody here can
   * open, naming something they were never shown. And the name has to be the
   * level's own, or the same member could put any 120 characters they liked on
   * a shelf everybody sees, under a name the log would then keep forever.
   *
   * `resolveForMagazine` rather than the picker's own list, and see its header
   * for why: the picker's cap is a reading aid, and using it here would refuse
   * a space its own twenty-fifth project from that project's own page.
   */
  const chosen = await resolveForMagazine(supabase, tenant.id, reference.data)
  if (!chosen) return { ok: false, error: 'That is not an XP this space can take in' }

  const parsed = takeInSchema.safeParse({ xpRef: chosen.ref, name: chosen.name })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'That is not an XP' }
  }

  try {
    await executeCommand({
      supabase,
      decider: magazineDecider,
      tenantId: tenant.id,
      streamId: magazineStreamId(tenant.id),
      command: { type: 'TakeInXp', xpRef: parsed.data.xpRef, name: parsed.data.name },
      metadata: { actorId: user.id },
    })
  } catch (error) {
    return toMagazineResult(error)
  }

  await runProjection(supabase, magazineProjection, tenant.id)
  revalidatePath(`/t/${tenant.slug}/arcade`)
  return { ok: true }
}

export async function putBackXpFor(context: TenantContext, xpRef: string): Promise<MagazineResult> {
  const parsed = xpRefSchema.safeParse(xpRef)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'That is not an XP' }
  }

  const blocked = writeBlockedReason(context)
  if (blocked) return { ok: false, error: blocked }

  const { supabase, tenant, user } = context

  try {
    await executeCommand({
      supabase,
      decider: magazineDecider,
      tenantId: tenant.id,
      streamId: magazineStreamId(tenant.id),
      command: { type: 'PutBackXp', xpRef: parsed.data },
      metadata: { actorId: user.id },
    })
  } catch (error) {
    return toMagazineResult(error)
  }

  await runProjection(supabase, magazineProjection, tenant.id)
  revalidatePath(`/t/${tenant.slug}/arcade`)
  return { ok: true }
}
