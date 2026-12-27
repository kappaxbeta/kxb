import 'server-only'
import { revalidatePath } from 'next/cache'
import { roomGroupSchema, setRoomGroupSchema } from '@/domain/rooms/commands'
import { assertOwned, guardFrom, run, type RoomResult } from '@/domain/rooms/open'
import { listRooms, type RoomView } from '@/domain/rooms/queries'
import type { TenantContext } from '@/lib/tenant'

/**
 * Which caption a room is listed under, and a caption as a whole.
 *
 * A group is not a thing that exists: it is a name several rooms carry (see
 * `setRoomGroup` in `actions.ts`). So renaming one is the same event on every
 * room under it, and deleting one is taking the name off them all - the rooms
 * stay. The web leaves that loop to its caller; the phone asks for it in one
 * request, because a dozen round trips from a train is how a group ends up half
 * renamed.
 */

export async function setRoomGroupFor(
  context: TenantContext,
  roomId: string,
  group: string | null,
): Promise<RoomResult> {
  const parsed = setRoomGroupSchema.safeParse({ roomId, group })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid group' }
  }

  const guarded = guardFrom(context)
  if (!guarded.ok) return guarded

  const owned = await assertOwned(guarded.supabase, guarded.tenantId, parsed.data.roomId)
  if (!owned.ok) return owned

  return run(
    guarded,
    parsed.data.roomId,
    { type: 'SetRoomGroup', actorId: guarded.userId, group: parsed.data.group },
    owned.slug,
  )
}

export type GroupResult = { ok: true } | { ok: false; error: string }

/**
 * Give a whole group another name, or none.
 *
 * Unlisted rooms are included: one left behind would keep the old caption alive
 * in the list of the only people who can see it.
 */
export async function editRoomGroupFor(
  context: TenantContext,
  group: string,
  to: string | null,
): Promise<GroupResult> {
  return captionRooms(
    context,
    to,
    (room) => room.group === group,
    'That group is not here any more',
  )
}

/**
 * Make a group, out of the rooms that go in it.
 *
 * Rooms that are not this space's, or were closed meanwhile, are simply not
 * among the ones found; only when none is left is it refused.
 */
export async function createRoomGroupFor(
  context: TenantContext,
  group: string,
  roomIds: string[],
): Promise<GroupResult> {
  const chosen = new Set(roomIds)
  return captionRooms(
    context,
    group,
    (room) => chosen.has(room.roomId),
    'Those rooms are not here any more',
  )
}

/**
 * Put one caption on every room that matches.
 *
 * Stops at the first refusal, with the server's sentence; what was already moved
 * stays moved, and asking again finishes the rest. A room that carries the
 * caption already logs nothing - the decider's rule.
 */
async function captionRooms(
  context: TenantContext,
  caption: string | null,
  matches: (room: RoomView) => boolean,
  none: string,
): Promise<GroupResult> {
  const name = roomGroupSchema.safeParse(caption)
  if (!name.success) {
    return { ok: false, error: name.error.issues[0]?.message ?? 'Invalid group' }
  }

  const guarded = guardFrom(context)
  if (!guarded.ok) return guarded

  const rooms = (
    await listRooms(guarded.supabase, guarded.tenantId, { includePrivate: true })
  ).filter(matches)
  if (rooms.length === 0) return { ok: false, error: none }

  let refused: GroupResult | null = null
  for (const room of rooms) {
    const result = await run(
      guarded,
      room.roomId,
      { type: 'SetRoomGroup', actorId: guarded.userId, group: name.data },
      room.slug,
      // Once, at the end, rather than per room.
      false,
    )
    if (!result.ok) {
      refused = result
      break
    }
  }

  revalidatePath(`/t/${guarded.slug}`, 'layout')
  return refused ?? { ok: true }
}
