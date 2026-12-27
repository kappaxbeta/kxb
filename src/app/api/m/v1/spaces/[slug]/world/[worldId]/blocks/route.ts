import { NextResponse } from 'next/server'
import { worldEditSchema, type WorldEditResponse } from '@kxb/api'
import { applyEditsFor } from '@/domain/lounge/edit'
import { requireBearerTenant, apiError } from '@/lib/mobile/auth'

/**
 * Laying and breaking blocks, from a phone.
 *
 * The whole of building - the allow-list, the write gates, the mode, the
 * world's naming rule and its size budget, the per-chunk commands - is
 * `applyEditsFor` in `src/domain/lounge/edit.ts`, which is also what the
 * web's Server Action runs. This route is only the bearer door in front of
 * it, exactly as the chat route stands in front of `say.ts`.
 *
 * Every refusal the domain writes is a sentence for the person who pressed
 * the button, so they all travel as `blocked` with the sentence attached -
 * the phone drew the block optimistically and its job on refusal is to undo
 * that and show why. `invalid` is reserved for a body that did not parse,
 * which is a bug in the app rather than something a person did.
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

  const parsed = worldEditSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'That is not an edit.')

  const door = await requireBearerTenant(request, slug)
  if (!door.ok) return door.response

  const result = await applyEditsFor(door.context, parsed.data, worldId)
  if (!result.ok) return apiError('blocked', 403, result.error)

  const body: WorldEditResponse = { applied: result.applied }
  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
