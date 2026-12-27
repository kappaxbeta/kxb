import { NextResponse } from 'next/server'
import { discardUninvitedAccount, mayRegister } from '@/domain/access/gate'
import { apiError, requireBearerUser } from '@/lib/mobile/auth'

/**
 * "May this account exist?" - asked by the phone right after a Google sign-in.
 *
 * The web asks this in `/auth/callback`, the one place an OAuth sign-in passes
 * through on the server. The phone's Google sign-in never passes through a
 * server of ours: the auth server hands the app a one-time code, and the app
 * swaps it for a session itself (PKCE - the code is useless without the
 * verifier the app holds). So an account Google just created has existed for
 * a second or two with nobody having checked the registration gate, and this
 * is the check, run before the app lets anybody in.
 *
 * "New" here is the age of the account, not the web callback's
 * created-vs-last-sign-in gap. The phone's exchange happens after the sign-in
 * sheet has closed and the app has woken, which can stretch that gap past the
 * web's five seconds; the sixty used here is the same fence
 * `discardUninvitedAccount` keeps, so anything this calls new is something the
 * discard is still allowed to undo.
 *
 * An account that already existed is never touched. Sign-in is not gated, on
 * the web or here.
 */
const NEW_FOR_MS = 60_000

export async function POST(request: Request) {
  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const { user } = auth
  const age = Date.now() - new Date(user.created_at).getTime()

  if (user.is_anonymous || !(age < NEW_FOR_MS)) {
    return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
  }

  const admission = await mayRegister(user.email ?? '', null)
  if (admission.ok) {
    return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
  }

  // The same undo the web callback does: the account goes, and the phone
  // drops the session it was holding for it.
  await discardUninvitedAccount(user.id)

  return apiError(
    'blocked',
    403,
    admission.waitlist
      ? 'Sign-up is by invitation at the moment. Join the waiting list on kxb.team.'
      : admission.error,
  )
}
