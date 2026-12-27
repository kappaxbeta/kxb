import { NextResponse } from 'next/server'
import { newRoomGroupSchema, roomGroupEditSchema } from '@kxb/api'
import { createRoomGroupFor, editRoomGroupFor } from '@/domain/rooms/groups'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Make a group of some rooms, rename one, or delete it and keep the rooms.
 *
 * Beside `rooms` rather than under it: `/rooms/groups` would be the address of a
 * room somebody called "Groups".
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

  const parsed = newRoomGroupSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'That is not a group.')
  }

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response
  if (!door.context.features.lounge) return apiError('notFound', 404, 'No such space.')

  const result = await createRoomGroupFor(door.context, parsed.data.group, parsed.data.rooms)
  if (!result.ok) return apiError('blocked', 403, result.error)
  return NextResponse.json({ ok: true }, { status: 201 })
}

/** One change to a whole group: `to` is its new name, or null to delete it. */
export async function PATCH(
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

  const parsed = roomGroupEditSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'That is not a change.')
  }

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response
  if (!door.context.features.lounge) return apiError('notFound', 404, 'No such space.')

  const result = await editRoomGroupFor(door.context, parsed.data.group, parsed.data.to)
  if (!result.ok) return apiError('blocked', 403, result.error)
  return NextResponse.json({ ok: true })
}
