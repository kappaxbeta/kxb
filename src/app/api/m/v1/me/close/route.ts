import { NextResponse } from 'next/server'
import { closeAccountSchema, type CloseAccountPreview } from '@kxb/api'
import { closeAccount } from '@/domain/account/close'
import { closeObstacles } from '@/domain/account/obstacles'
import { passwordMatches, signedInWithPassword } from '@/domain/account/password'
import { apiError, bearerToken, requireBearerUser } from '@/lib/mobile/auth'

/**
 * Closing your account from the phone - the App Store's 5.1.1(v) asks that an
 * app which makes accounts can also end them, inside the app.
 *
 * Everything that decides anything is `closeAccount`, the same function the
 * web's settings panel runs: refuse while a space would be stranded, archive
 * the ones nobody else is in, leave the rest, then tombstone the auth row.
 * This route only translates. See `src/domain/account/close.ts` for why it is
 * a tombstone and never `deleteUser`.
 *
 * GET is the preview the confirmation screen draws from, so it can say which
 * spaces will be archived before the person says yes rather than after.
 * POST with `archiveShared` archives the stranded spaces too instead of
 * refusing - the phone's "archive them for me" box, ticked by the person.
 *
 * A session that signed in with a password must send it (`needsPassword` on
 * the preview says so), and it is checked before a single space is touched.
 * Google, Apple and mail-link sessions confirm with the phone's alert alone.
 * See `src/domain/account/password.ts` for why it is the session that decides.
 */
export async function GET(request: Request) {
  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  if (auth.user.is_anonymous) {
    return apiError('blocked', 403, 'A visitor pass is not an account.')
  }

  const obstacles = await closeObstacles(auth.supabase, auth.user.id)
  const needsPassword = signedInWithPassword(bearerToken(request) ?? '')
  const body: CloseAccountPreview = { ...obstacles, needsPassword }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = closeAccountSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, 'Say yes to close the account.')
  }

  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  /*
   * Before anything else, because everything after it is a step that cannot
   * be taken back. "Type your password" and "wrong password" are one sentence
   * on purpose: an older app that sends none hears what to do, not a riddle.
   */
  if (!auth.user.is_anonymous && signedInWithPassword(bearerToken(request) ?? '')) {
    const typed = parsed.data.password
    if (!typed || !(await passwordMatches(auth.user, typed))) {
      return apiError('blocked', 403, 'That is not the password for this account. Type it to delete the account.')
    }
  }

  const result = await closeAccount(auth.supabase, auth.user, {
    archiveShared: parsed.data.archiveShared === true,
  })

  if (!result.ok) {
    // The one refusal a person can do something about: name the spaces.
    const names = result.obstacles?.handOver.map((space) => space.name) ?? []
    const message = names.length
      ? `${result.error}: ${names.join(', ')}. Make someone else an owner there, or archive it, first.`
      : result.error
    return apiError('blocked', 403, message)
  }

  /*
   * 204, and no sign-out here: `closeAccount` already revoked every session
   * on the auth server. The phone drops its own copy when this answers.
   */
  return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}
