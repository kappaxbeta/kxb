import { NextResponse } from 'next/server'
import { messageReportBodySchema } from '@kxb/api'
import { reportMessageFor } from '@/domain/moderation/report-message'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Report a chat message from the phone: `POST /spaces/:slug/chat/report`
 * with `{ messageId, reason }`.
 *
 * The same rules as the web's "Report" on a chat line - `reportMessageFor` is
 * the one copy - reached through the bearer door. The reporter is the token's
 * account and is never shown to anybody in the space.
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

  const parsed = messageReportBodySchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'Say a little about what is wrong.')

  const door = await requireBearerTenant(request, slug)
  if (!door.ok) return door.response

  const result = await reportMessageFor(door.context, parsed.data.messageId, parsed.data.reason)
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ ok: true }, { headers: { 'cache-control': 'no-store' } })
}
