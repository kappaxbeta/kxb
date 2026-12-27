import { NextResponse } from 'next/server'
import { roomEditSchema, type RoomResponse } from '@kxb/api'
import { closeRoomFor } from '@/domain/rooms/close'
import { setRoomGroupFor } from '@/domain/rooms/groups'
import { ROOM_ICONS, ROOM_TINTS, type RoomIcon, type RoomTint } from '@/domain/rooms/look'
import { renameRoomFor, setRoomIconFor, setRoomTintFor } from '@/domain/rooms/settings'
import { roomOccupancy } from '@/domain/rooms/occupancy'
import { findRoomBySlug } from '@/domain/rooms/queries'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'
import type { TenantContext } from '@/lib/tenant'

/**
 * One room, by the name in its URL.
 *
 * The phone's version of standing in the doorway. It cannot walk in - the room
 * is a WebGL scene and this app is not one - so what it answers is everything
 * you would want to know before deciding to open a laptop: what the room is,
 * who is in it, and whether there is space.
 *
 * `roomOccupancy` rather than the head counts on the list, because this is the
 * one place the *cap* matters: the count and the ceiling are two halves of "can
 * I get in", and the ceiling can come from the room, the space or an event. The
 * function that resolves that is the one the door itself uses.
 *
 * Null for both "does not exist" and "you may not see it", which is
 * `findRoomBySlug`'s own contract and the line this API draws everywhere: a 404
 * confirms nothing.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; roomSlug: string }> },
) {
  const { slug, roomSlug } = await params

  const door = await requireBearerTenant(request, slug)
  if (!door.ok) return door.response

  const { supabase, tenant, event } = door.context

  const room = await findRoomBySlug(supabase, tenant.id, roomSlug)
  if (!room) return apiError('notFound', 404, 'No such room.')

  const occupancy = (await roomOccupancy(supabase, tenant.id, [room], event)).get(room.roomId)

  const body: RoomResponse = {
    room: {
      id: room.roomId,
      name: room.name,
      slug: room.slug,
      visibility: room.visibility,
      mode: room.mode,
      heads: occupancy?.count ?? 0,
      /** Null is "no cap in force", which is not the same as a cap of none. */
      cap: occupancy?.cap ?? null,
      /**
       * Resolved here rather than inferred from the two numbers above.
       *
       * `full` is the door's own answer - it comes from the same function the
       * door uses - and a phone comparing count against cap would be a second
       * copy of a rule that already has three inputs (the room, the space, an
       * event) and one authority.
       */
      full: occupancy?.full ?? false,
      group: room.group,
      icon: room.icon,
      tint: room.tint,
      isLevel: room.xpRef !== null,
      /**
       * A level whose round has started takes no newcomers. Sent as the stamp
       * rather than as a boolean so the app can say *when* it began - "started
       * eight minutes ago" is the difference between a closed door and a wait.
       */
      roundStartedAt: room.roundStartedAt,
      createdAt: room.createdAt,
    },
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** A room of this space by its address or its id - the world screen knows only the id. */
async function roomIdOf(context: TenantContext, named: string): Promise<string | null> {
  if (UUID.test(named)) return named
  return (await findRoomBySlug(context.supabase, context.tenant.id, named))?.roomId ?? null
}

/**
 * Rename a room, or set its icon, colour or group - the phone's room settings, the
 * web rail's own controls. The room is named by its address or by its id
 * (the world screen knows only the id); `renameRoomFor` and friends are the
 * web actions' own functions, owner or admin, and refuse a room of another
 * space.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string; roomSlug: string }> },
) {
  const { slug, roomSlug } = await params

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }
  const parsed = roomEditSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'That is not a change.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response
  if (!door.context.features.lounge) return apiError('notFound', 404, 'No such room.')

  const roomId = await roomIdOf(door.context, roomSlug)
  if (!roomId) return apiError('notFound', 404, 'No such room.')

  const change = parsed.data
  const result =
    'name' in change
      ? await renameRoomFor(door.context, roomId, change.name)
      : 'group' in change
        ? await setRoomGroupFor(door.context, roomId, change.group)
        : 'icon' in change
        ? change.icon !== null && !(ROOM_ICONS as readonly string[]).includes(change.icon)
          ? ({ ok: false, error: 'That is not an icon.' } as const)
          : await setRoomIconFor(door.context, roomId, change.icon as RoomIcon | null)
        : change.tint !== null && !(ROOM_TINTS as readonly string[]).includes(change.tint)
          ? ({ ok: false, error: 'That is not a colour.' } as const)
          : await setRoomTintFor(door.context, roomId, change.tint as RoomTint | null)

  if (!result.ok) return apiError('blocked', 403, result.error)
  return NextResponse.json({ ok: true })
}

/**
 * Take a room down. `closeRoomFor` is the web's own: owner or admin, and only a
 * room of this space. What was built in it is kept; its name is free again.
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string; roomSlug: string }> },
) {
  const { slug, roomSlug } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response
  if (!door.context.features.lounge) return apiError('notFound', 404, 'No such room.')

  const roomId = await roomIdOf(door.context, roomSlug)
  if (!roomId) return apiError('notFound', 404, 'No such room.')

  const result = await closeRoomFor(door.context, roomId)
  if (!result.ok) return apiError('blocked', 403, result.error)
  return NextResponse.json({ ok: true })
}
