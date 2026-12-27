import { NextResponse } from 'next/server'
import { goalChangeSchema } from '@kxb/api'
import { dispatchFor } from '@/domain/lounge/goal-dispatch'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * One mark: change its kind, its size or its facing (PATCH), or take it down
 * (DELETE). Each is one command on the mark's own stream through
 * `dispatchFor`, exactly as the web picker's steppers and buttons send them.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string; worldId: string; id: string }> },
) {
  const { slug, worldId, id } = await params

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = goalChangeSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'That is not a change to a mark.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const change = parsed.data
  const result = await dispatchFor(door.context, worldId, id, () =>
    'kind' in change
      ? { type: 'SetGoalTeam', kind: change.kind }
      : 'width' in change
        ? { type: 'ResizeGoal', width: change.width, height: change.height }
        : { type: 'RotateGoal', facing: change.facing },
  )
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ ok: true })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string; worldId: string; id: string }> },
) {
  const { slug, worldId, id } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const result = await dispatchFor(door.context, worldId, id, () => ({ type: 'RemoveGoal' }))
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ ok: true })
}
