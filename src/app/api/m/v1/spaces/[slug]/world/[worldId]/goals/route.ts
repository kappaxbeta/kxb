import { NextResponse } from 'next/server'
import { newGoalSchema } from '@kxb/api'
import { placeGoalFor } from '@/domain/lounge/goal-dispatch'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Stand a new mark - a team's goal, a start or a finish - in this world.
 *
 * The rules are `placeGoalFor`'s, the same the web's picker runs: write
 * access, creative mode, at most eight marks. The phone sends a whole mark
 * (kind, cell, size, facing); the id is minted on the server.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string; worldId: string }> },
) {
  const { slug, worldId } = await params

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = newGoalSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'That is not a mark.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const result = await placeGoalFor(door.context, parsed.data, worldId)
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ id: result.id }, { status: 201 })
}
