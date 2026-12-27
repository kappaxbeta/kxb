import { NextResponse } from 'next/server'
import { arcadeRoomSchema } from '@kxb/api'
import { keepLevelAsRoom } from '@/domain/xps/keep'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'
import { xpOpen } from '@/lib/tenant'

/**
 * Open a room that is a level, from the app's Arcade.
 *
 * `keepLevelAsRoom` is what the web's Play tab runs, so the same levels may
 * stand, the same people may open them, and the same limit on XP places refuses
 * one too many - in a sentence, passed on as written.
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

  const parsed = arcadeRoomSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'That is not a level.')
  }

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response
  if (!xpOpen(door.context)) return apiError('notFound', 404, 'This space has no arcade.')
  if (!door.context.features.lounge) return apiError('notFound', 404, 'No such space.')

  const made = await keepLevelAsRoom(door.context, parsed.data.ref, parsed.data.name)
  if (!made.ok) return apiError('blocked', 403, made.error)

  return NextResponse.json(
    { roomId: made.roomId, slug: made.slug },
    { status: 201, headers: { 'cache-control': 'no-store' } },
  )
}
