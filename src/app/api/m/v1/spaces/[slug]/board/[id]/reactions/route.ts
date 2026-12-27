import { NextResponse } from 'next/server'
import { z } from 'zod'
import { reactSchema } from '@/domain/board/commands'
import { dispatchBoard } from '@/domain/board/dispatch'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Toggle one emote on one notice - a second press takes it back, exactly as
 * on the web, because the decider decides whether this is an add or a remove.
 * Guarded `anyone`, so a guest at an event can react where they can read.
 */
const BodySchema = z.object({ emote: z.number() })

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

  const body = BodySchema.safeParse(payload)
  const parsed = reactSchema.safeParse({ id, emote: body.success ? body.data.emote : null })
  if (!parsed.success) return apiError('invalid', 400, 'That is not an emote.')

  const door = await requireBearerTenant(request, slug, { guests: 'event', surface: 'board' })
  if (!door.ok) return door.response

  const result = await dispatchBoard(
    door.context,
    parsed.data.id,
    (actorId) => ({ type: 'ToggleReaction', actorId, emote: parsed.data.emote }),
    { guard: 'anyone' },
  )

  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ ok: true })
}
