import 'server-only'
import { randomUUID } from 'node:crypto'
import { createRoomSchema, xpRefSchema } from '@/domain/rooms/commands'
import { ROOM_CAP_MAX, ROOM_CAP_MIN } from '@/domain/rooms/events'
import { guardFrom, nameTaken, placesFull, run, taken, type RoomResult } from '@/domain/rooms/open'
import { roomSlug } from '@/domain/rooms/slug'
import type { TenantContext } from '@/lib/tenant'

/**
 * Open a room that *is* a level, on whatever context the caller resolved.
 *
 * Everything opening a room does, plus the reference - so the room has its own
 * topic, its own chat, its own door and its own row in the sidebar, and draws
 * the XP runtime instead of the lounge scene. docs/xp/backlog.md §11.5.
 *
 * Not an argument on `openRoomIn`, because the two are guarded differently in
 * one respect that matters: this one needs somebody to have proved the space may
 * *play* that level. `keepLevelAsRoom` in `domain/xps/keep.ts` does, and is what
 * both doors go through. The reference's shape is checked here as well, because
 * "the caller checked" is the arrangement that fails the day there are two.
 *
 * `cap` is heads at once, from the level's own `players.max`: a board game for
 * four opens a room capped at four, so the fifth person meets `admitToRoom` and
 * a sentence rather than a board with no seat. Ignored outside what a room may
 * be capped at - a level for one is below `ROOM_CAP_MIN`, and the room does not
 * pretend to enforce a number it has no shape for.
 */
export async function openLevelRoomFor(
  context: TenantContext,
  name: string,
  xpRef: string,
  cap?: number,
): Promise<RoomResult> {
  // The same shape `setRoomXp` checks and the read model's constraint enforces,
  // written once in the schema next door.
  if (!xpRefSchema.safeParse(xpRef).success) {
    return { ok: false, error: 'That is not a level' }
  }

  const parsed = createRoomSchema.safeParse({ name, visibility: 'open' })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid name' }
  }

  const guarded = guardFrom(context)
  if (!guarded.ok) return guarded

  const full = await placesFull(guarded, 'xp')
  if (full) return { ok: false, error: full }

  const roomId = randomUUID()
  const candidate = roomSlug(parsed.data.name, roomId)

  if (await nameTaken(guarded.supabase, guarded.tenantId, candidate)) {
    return { ok: false, error: taken(parsed.data.name) }
  }

  return run(
    guarded,
    roomId,
    {
      type: 'CreateRoom',
      actorId: guarded.userId,
      name: parsed.data.name,
      visibility: parsed.data.visibility,
      xpRef,
      ...(cap !== undefined && cap >= ROOM_CAP_MIN && cap <= ROOM_CAP_MAX ? { cap } : {}),
    },
    candidate,
  )
}
