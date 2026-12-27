import { NextResponse } from 'next/server'
import { worldReportBodySchema } from '@kxb/api'
import { reportWorldFor } from '@/domain/worlds/report'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Report a community world from the phone's Worlds tab. The web's own report
 * (`/worlds/:id`): one per person per world, and `offensive` reaches a human.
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
  const parsed = worldReportBodySchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'Pick what is wrong with it.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response
  if (!door.context.features.worlds || !door.context.features.battle) {
    return apiError('notFound', 404, 'This space cannot take worlds from the community.')
  }

  const result = await reportWorldFor(door.context.supabase, door.context.user.id, {
    id,
    reason: parsed.data.reason,
  })
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ ok: true }, { headers: { 'cache-control': 'no-store' } })
}
