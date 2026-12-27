import { NextResponse } from 'next/server'
import { blueprintReportBodySchema } from '@kxb/api'
import { reportContentFor } from '@/domain/moderation/report-content'
import { listBlueprints } from '@/domain/thingiverse/queries'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'
import { thingiverseOpen } from '@/lib/tenant'

/**
 * Report a blueprint from the phone, by its id on the shelf.
 *
 * Lands in the backoffice's queue of reported things, under the name it has
 * now. Whoever drew it is never told who said so. Found on the shelf the caller
 * sees, so only a thing they could have come across - and not their own, which
 * they can simply retire.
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
  const parsed = blueprintReportBodySchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'Say a little about what is wrong.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response
  if (!thingiverseOpen(door.context)) return apiError('notFound', 404, 'No such space.')

  const { supabase, tenant, user } = door.context
  const shelf = await listBlueprints(supabase, tenant.id, user.id)
  const blueprint = shelf.find((one) => one.id === id && !one.mine)
  if (!blueprint) return apiError('notFound', 404, 'That is not on your shelf any more.')

  const result = await reportContentFor(door.context, {
    kind: blueprint.spec.vehicle ? 'vehicle' : 'blueprint',
    targetId: blueprint.id,
    title: blueprint.name,
    reason: parsed.data.reason,
  })
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ ok: true }, { headers: { 'cache-control': 'no-store' } })
}
