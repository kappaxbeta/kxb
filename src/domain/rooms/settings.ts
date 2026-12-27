import 'server-only'
import { renameRoomSchema, setRoomIconSchema, setRoomTintSchema } from '@/domain/rooms/commands'
import type { RoomIcon, RoomTint } from '@/domain/rooms/look'
import { assertOwned, guardFrom, nameTaken, run, taken, type RoomResult } from '@/domain/rooms/open'
import { roomSlug } from '@/domain/rooms/slug'
import type { TenantContext } from '@/lib/tenant'

/**
 * A room's name, icon and colour, on whatever context the caller resolved.
 *
 * Lifted out of `actions.ts` for the phone's room settings (`PATCH
 * /api/m/v1/spaces/[slug]/rooms/[room]`), the split `battle/dispatch.ts` and
 * `lounge/goal-dispatch.ts` made: the web's server actions resolve a context
 * from the cookie and call these, the phone's route resolves one from a
 * bearer token and calls the same. `guardFrom` is the owner-or-admin gate
 * both doors share; the caller has already asked `requireFeature`.
 */

export async function renameRoomFor(
  context: TenantContext,
  roomId: string,
  name: string,
): Promise<RoomResult> {
  const parsed = renameRoomSchema.safeParse({ roomId, name })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid name' }
  }

  const guarded = guardFrom(context)
  if (!guarded.ok) return guarded

  const owned = await assertOwned(guarded.supabase, guarded.tenantId, parsed.data.roomId)
  if (!owned.ok) return owned

  // The room's address follows its name, so a name another room's address
  // already answers to is refused rather than silently suffixed.
  const candidate = roomSlug(parsed.data.name, parsed.data.roomId)
  const clash = await nameTaken(guarded.supabase, guarded.tenantId, candidate, parsed.data.roomId)
  if (clash) return { ok: false, error: taken(parsed.data.name) }

  return run(
    guarded,
    parsed.data.roomId,
    { type: 'RenameRoom', actorId: guarded.userId, name: parsed.data.name },
    candidate,
  )
}

export async function setRoomIconFor(
  context: TenantContext,
  roomId: string,
  icon: RoomIcon | null,
): Promise<RoomResult> {
  const parsed = setRoomIconSchema.safeParse({ roomId, icon })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'That is not an icon' }
  }

  const guarded = guardFrom(context)
  if (!guarded.ok) return guarded

  const owned = await assertOwned(guarded.supabase, guarded.tenantId, parsed.data.roomId)
  if (!owned.ok) return owned

  return run(
    guarded,
    parsed.data.roomId,
    { type: 'SetRoomIcon', actorId: guarded.userId, icon: parsed.data.icon },
    owned.slug,
  )
}

export async function setRoomTintFor(
  context: TenantContext,
  roomId: string,
  tint: RoomTint | null,
): Promise<RoomResult> {
  const parsed = setRoomTintSchema.safeParse({ roomId, tint })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'That is not a colour' }
  }

  const guarded = guardFrom(context)
  if (!guarded.ok) return guarded

  const owned = await assertOwned(guarded.supabase, guarded.tenantId, parsed.data.roomId)
  if (!owned.ok) return owned

  return run(
    guarded,
    parsed.data.roomId,
    { type: 'SetRoomTint', actorId: guarded.userId, tint: parsed.data.tint },
    owned.slug,
  )
}
