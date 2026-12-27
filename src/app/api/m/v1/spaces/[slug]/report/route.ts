import { NextResponse } from 'next/server'
import { spaceReportBodySchema } from '@kxb/api'
import { reportSpaceFor } from '@/domain/moderation/space-reports'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Report a space - its lobby, its rooms, its name - from the phone.
 *
 * Lands in the backoffice's "Reported spaces" queue. The space never learns
 * who reported it.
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

  const parsed = spaceReportBodySchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'Pick what is wrong.')

  const door = await requireBearerTenant(request, slug)
  if (!door.ok) return door.response

  const result = await reportSpaceFor(door.context, parsed.data)
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ ok: true }, { headers: { 'cache-control': 'no-store' } })
}
