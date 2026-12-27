import { NextResponse } from 'next/server'
import { MAX_BODIES, type BodiesResponse, type WorldBodyView } from '@kxb/api'
import { apiError, requireBearerUser } from '@/lib/mobile/auth'
import { bodyForLook } from '@/lib/mobile/bodies'

/**
 * Other people's looks, as bodies a phone can draw.
 *
 * `GET /api/m/v1/bodies?look=fox&look=adventurers/Knight`
 *
 * The phone hears looks on the room's presence channel and has no way to turn
 * a skin into a file - see `@/lib/mobile/bodies` for why, and for the rule.
 * Signed in, but not scoped to a space: a look is a catalogue fact, the same
 * for everybody, and the files it names are public assets the web serves to
 * anyone. The bearer check is there so this is not an open catalogue probe,
 * not because the answer is secret.
 *
 * Cacheable for a while: a look's file changes only when a pack is re-cut,
 * which is a deploy.
 */
export async function GET(request: Request) {
  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const looks = [...new Set(new URL(request.url).searchParams.getAll('look'))]
  if (looks.length === 0) return apiError('invalid', 400, 'Ask about at least one look.')
  if (looks.length > MAX_BODIES) return apiError('invalid', 400, 'That is too many looks at once.')

  const bodies: Record<string, WorldBodyView> = {}
  for (const look of looks) {
    if (look.length > 128) continue
    const body = bodyForLook(look)
    if (body) bodies[look] = body
  }

  const response: BodiesResponse = { bodies }
  return NextResponse.json(response, {
    headers: { 'cache-control': 'private, max-age=3600' },
  })
}
