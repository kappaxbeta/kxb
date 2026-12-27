import 'server-only'
import { roomIdSchema } from '@/domain/rooms/commands'
import { assertOwned, guardFrom, run, type RoomResult } from '@/domain/rooms/open'
import type { TenantContext } from '@/lib/tenant'

/**
 * Close a room, for both doors: the web's `closeRoom` action and the phone's
 * `DELETE /rooms/[room]`. Owner or admin, from `guardFrom`. What closing does
 * and does not take away is written at the action.
 */
export async function closeRoomFor(context: TenantContext, roomId: string): Promise<RoomResult> {
  const parsed = roomIdSchema.safeParse({ roomId })
  if (!parsed.success) return { ok: false, error: 'Invalid room' }

  const guarded = guardFrom(context)
  if (!guarded.ok) return guarded

  const owned = await assertOwned(guarded.supabase, guarded.tenantId, parsed.data.roomId)
  if (!owned.ok) return owned

  return run(
    guarded,
    parsed.data.roomId,
    { type: 'CloseRoom', actorId: guarded.userId },
    owned.slug,
  )
}
