import { NextResponse } from 'next/server'
import { postReportBodySchema } from '@kxb/api'
import { reportPostFor } from '@/domain/moderation/report-post'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Report a notice on the pinwall from the phone:
 * `POST /spaces/:slug/board/:id/report` with `{ reason }`.
 *
 * `reportPostFor` is the one copy of the rules; this only translates. It lands
 * in the "Reported posts" queue on `/ovaloffice/reports`, and the reporter is
 * never shown to anybody in the space. Members only - the board door admits
 * event guests to read and react, but a report is durable and a guest writes
 * nothing durable, which `reportPostFor` and the insert policy both enforce.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  const { slug, id } = await params

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = postReportBodySchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'Say a little about what is wrong.')

  const door = await requireBearerTenant(request, slug, { guests: 'event', surface: 'board' })
  if (!door.ok) return door.response

  const result = await reportPostFor(door.context, id, parsed.data.reason)
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ ok: true }, { headers: { 'cache-control': 'no-store' } })
}
