import { NextResponse } from 'next/server'
import { arrivalSchema } from '@kxb/api'
import { clearWorldSpawnFor, setWorldSpawnFor } from '@/domain/lounge/goal-dispatch'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Where people come in: set the door to a cell (PUT) or take it away (DELETE),
 * so arrivals go back to the middle. The web picker's Arrival tab, through the
 * same `world_spawns` writes and the same owner/admin policy.
 */
export async function PUT(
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

  const parsed = arrivalSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'That is not a place to arrive.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const result = await setWorldSpawnFor(door.context, parsed.data, worldId)
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ ok: true })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string; worldId: string }> },
) {
  const { slug, worldId } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const result = await clearWorldSpawnFor(door.context, worldId)
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ ok: true })
}
