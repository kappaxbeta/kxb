import type { User } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { apiError } from '@/lib/mobile/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

/**
 * A web session for somebody the app has already signed in - the machinery
 * every "open this page of the site inside the app" route goes through.
 *
 * The app holds a bearer token; the site reads cookies. Rather than share the
 * app's refresh token - which rotates on every refresh, so two clients holding
 * one sign each other out - this opens a *new* session for the same person:
 * the service role mints a one-time sign-in link for the account's own address,
 * and it is spent here, at once, through the cookie client, whose `setAll`
 * writes the session onto the response the route returns. No mail is sent and
 * the link never leaves the server.
 *
 * Not through `/auth/confirm`, deliberately: that route records the address as
 * *verified* when a link is spent, which is true of a link somebody opened from
 * their inbox and not of one this server minted.
 *
 * Returns null when the cookies are set, or the refusal to answer with.
 */
export async function openWebSession(user: User): Promise<NextResponse | null> {
  if (!user.email) {
    return apiError('blocked', 403, 'This account has no address to open the page with.')
  }

  const admin = createAdminClient()
  const { data: link, error: linkError } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email: user.email,
  })
  const tokenHash = link?.properties?.hashed_token
  if (linkError || !tokenHash) {
    return apiError('invalid', 500, 'The page could not be opened. Try again.')
  }

  // The minted link's user is checked against the bearer's, so an address that
  // somehow resolved to somebody else is refused - and that session dropped.
  const supabase = await createClient()
  const { data: verified, error: verifyError } = await supabase.auth.verifyOtp({
    type: 'magiclink',
    token_hash: tokenHash,
  })
  if (verifyError || verified.user?.id !== user.id) {
    if (!verifyError) await supabase.auth.signOut({ scope: 'local' })
    return apiError('invalid', 500, 'The page could not be opened. Try again.')
  }

  return null
}

/**
 * Where to go next, answered the way the asker wants it.
 *
 * The app asks from a page it loaded on this server's own address, with
 * `fetch` - because a WebView's first request cannot carry an Authorization
 * header on Android - and wants to be told where to go: JSON. Anything else
 * gets a redirect. Either way the cookies are already on this response.
 *
 * A relative address in both: the WebView may have reached this server by an
 * address that is not its canonical one (a LAN address in development), and the
 * page has to open on the same host the cookies were just set for.
 */
export function answerWithNext(request: Request, next: string): NextResponse {
  if (request.headers.get('accept')?.includes('application/json')) {
    return NextResponse.json({ next }, { headers: { 'cache-control': 'no-store' } })
  }
  return new NextResponse(null, {
    status: 303,
    headers: { Location: next, 'cache-control': 'no-store' },
  })
}
