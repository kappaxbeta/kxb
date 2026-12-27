import { NextResponse } from 'next/server'
import { blockBodySchema, type BlockedResponse } from '@kxb/api'
import { listBlockedPeople } from '@/domain/blocks/queries'
import { blockFor, unblockFor } from '@/domain/blocks/write'
import { apiError, requireBearerUser } from '@/lib/mobile/auth'

/**
 * The people you have blocked, and blocking or unblocking one.
 *
 * Account-wide, like the web's: a block follows you into every space. The
 * select policy on chat already drops a blocked person's messages from every
 * read; the phone keeps the list too, to drop the ones that arrive live.
 * Writes run through `blocks/write.ts`, the same copy the web's Server
 * Actions use, with the token's own RLS-scoped client.
 */

export async function GET(request: Request) {
  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const body: BlockedResponse = { blocked: await listBlockedPeople(auth.supabase) }
  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

async function write(request: Request, run: typeof blockFor) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = blockBodySchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'Not somebody who can be blocked.')

  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const result = await run(auth.supabase, auth.user.id, parsed.data.userId)
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ ok: true }, { headers: { 'cache-control': 'no-store' } })
}

export async function POST(request: Request) {
  return write(request, blockFor)
}

export async function DELETE(request: Request) {
  return write(request, unblockFor)
}
