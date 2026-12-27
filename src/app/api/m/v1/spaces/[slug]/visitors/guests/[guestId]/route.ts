import { NextResponse } from 'next/server'
import { visitorActSchema } from '@kxb/api'
import {
  admitGuestFor,
  banGuestFor,
  liftBanFor,
  refuseGuestFor,
  removeGuestFor,
} from '@/domain/guests/hosting'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * What to do about one visitor: remove, ban, unban, admit or refuse.
 *
 * One route with a verb, because the phone holds one row per person with a few
 * buttons on it. Each verb is the web's own function, so who may press it is
 * decided there - remove, ban and unban for an owner or admin, a knock for
 * anybody in the space - and a refusal comes back as `blocked` with the
 * sentence the web would have shown.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string; guestId: string }> },
) {
  const { slug, guestId } = await params

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = visitorActSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'Say what to do with them.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response
  const { context } = door

  const act = parsed.data
  const result =
    act.act === 'remove'
      ? await removeGuestFor(context, guestId)
      : act.act === 'ban'
        ? await banGuestFor(context, guestId, act.reason)
        : act.act === 'unban'
          ? await liftBanFor(context, guestId)
          : act.act === 'admit'
            ? await admitGuestFor(context, guestId)
            : await refuseGuestFor(context, guestId)

  if (!result.ok) return apiError('blocked', 403, result.error)

  return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}
