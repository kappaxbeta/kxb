/**
 * Where the cookie notice is shown: the public pages, to somebody arriving.
 *
 * It says one thing - that the site uses the cookies it needs to work - and that
 * is worth saying to a visitor before they decide to stay. Somebody signing in,
 * or already in, has made that decision; there it was a card across the bottom
 * of a login form, and across the Play button of a game.
 *
 * By path, because the session is not readable here: the root layout is static
 * and the cookie is the server's. Everything behind these prefixes is a
 * sign-in or asks for one. The phone app is the other case and is asked separately - see
 * `insideApp`.
 */
const PAST_THE_DOOR = [
  '/login',
  '/signup',
  '/de/login',
  '/de/signup',
  '/auth',
  '/welcome',
  '/onboarding',
  '/tenants',
  '/invitations',
  '/t',
  '/timed-out',
  '/ovaloffice',
]

export function showsCookieNotice(pathname: string): boolean {
  return !PAST_THE_DOOR.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}
