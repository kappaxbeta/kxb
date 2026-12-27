import { NextResponse } from 'next/server'
import { newRoomSchema, type RoomsResponse } from '@kxb/api'
import { roomHeads } from '@/domain/chat/queries'
import { roomAllowance } from '@/domain/rooms/allowance'
import { openRoomIn } from '@/domain/rooms/open'
import { listRooms } from '@/domain/rooms/queries'
import { hasRole } from '@/lib/tenant'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * The places in this space, with a head count on each.
 *
 * Two reads rather than one, matching the rail: the list comes from
 * `rooms_read_model` and the numbers from `world_occupancy`, which is
 * heartbeat rows keyed by world and can therefore answer the whole space in a
 * single query. A roster per room would be a join per row and is not what the
 * question is - "is anybody in there" is a number.
 *
 * The lounge is counted under the tenant's own id, which is what a lounge's
 * world id is everywhere else in the app, and is returned separately because
 * the lounge is not a room. It is where you are when you are not in one.
 *
 * Private rooms are included for members and hidden from guests, which is
 * `listRooms`' own switch rather than a filter invented here. RLS refuses the
 * rows underneath either way; the flag only decides whether we ask for them.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug)
  if (!door.ok) return door.response

  const { supabase, tenant } = door.context

  const [rooms, heads] = await Promise.all([
    listRooms(supabase, tenant.id, {
      includePrivate: hasRole(door.context, ['owner', 'admin', 'member']),
    }),
    roomHeads(supabase, tenant.id),
  ])

  const body: RoomsResponse = {
    loungeHeads: heads[tenant.id] ?? 0,
    // Only for whoever may open one: two more lookups, for a number that is of
    // no use to anybody else.
    ...(hasRole(door.context, ['owner', 'admin'])
      ? { allowance: await roomAllowance(door.context, rooms) }
      : {}),
    rooms: rooms.map((room) => ({
      id: room.roomId,
      name: room.name,
      slug: room.slug,
      visibility: room.visibility,
      mode: room.mode,
      heads: heads[room.roomId] ?? 0,
      group: room.group,
      icon: room.icon,
      tint: room.tint,
      // A boolean rather than the ref: the phone cannot run a level, so the
      // only true thing it can say is that this room is one.
      isLevel: room.xpRef !== null,
      createdAt: room.createdAt,
    })),
  }

  return NextResponse.json(body, {
    // A count that is twenty seconds from being wrong has no business in any
    // cache between here and the phone that asked.
    headers: { 'cache-control': 'no-store' },
  })
}

/**
 * Opening one.
 *
 * `openRoomIn` is the same function the web's rooms page calls, so everything
 * that decides whether a room may exist is asked once: the write gate, the
 * owner-or-admin rule, the place cap this space's plan allows, and the name
 * reservation - a room is addressed by its name, so two called the same thing
 * would be one URL pointing at two places.
 *
 * It is opened empty, exactly as on the web. There is no floor and nothing to
 * stand on until somebody lays one, and choosing a template on their behalf
 * would make the first thing they do in their new room be undoing it. That is
 * also why a phone can open a room it cannot furnish: the furnishing is a
 * different job, done in a browser, and the room is a real room in the meantime.
 *
 * The refusals are sentences and are shown as written - "this space is using
 * all 5 of its rooms" is an instruction, and a phone paraphrasing it would be
 * paraphrasing a plan it does not know the shape of.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = newRoomSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'Give the room a name.')
  }

  // Guests are refused before anything else here, unlike the read above: a
  // visitor may see which rooms exist and may not add to them.
  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  if (!door.context.features.lounge) return apiError('notFound', 404, 'No such space.')

  const made = await openRoomIn(door.context, parsed.data.name, parsed.data.visibility)
  if (!made.ok) return apiError('blocked', 403, made.error)

  return NextResponse.json(
    { roomId: made.roomId, slug: made.slug },
    { status: 201, headers: { 'cache-control': 'no-store' } },
  )
}
