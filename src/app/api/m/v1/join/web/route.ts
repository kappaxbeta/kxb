import { joinLinkSchema } from '@kxb/api'
import { apiError, requireBearerUser } from '@/lib/mobile/auth'
import { joinPathFrom } from '@/lib/mobile/join-path'
import { answerWithNext, openWebSession } from '@/lib/mobile/web-session'
import { env } from '@/lib/env'

/**
 * Joining a battle from the app - a scanned QR, a pasted link, or a code.
 *
 * See `packages/api/src/contract/join.ts`. The bearer is checked as every
 * account route checks it; the link is turned into a page of *this* site by
 * `joinPathFrom`, which refuses anything else before a session is opened for
 * it; and the answer is that path, with this person's own web session set on
 * the response - so the guest door sees who they are and lets a member in as
 * themselves rather than as a guest.
 *
 * POST, with the token in the `Authorization` header only, for the reason the
 * studio's handoff gives: another site cannot attach that header without a
 * preflight this route does not answer.
 */
export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'Send the link or the code.')
  }

  const parsed = joinLinkSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'Send the link or the code.')

  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const next = joinPathFrom(parsed.data.link, env.appUrl())
  if (!next) {
    return apiError('invalid', 400, 'That is not a kxb battle - scan the code on the match, or type its six letters.')
  }

  const refused = await openWebSession(auth.user)
  if (refused) return refused

  return answerWithNext(request, next)
}
