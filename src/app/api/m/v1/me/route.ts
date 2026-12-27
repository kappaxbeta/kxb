import { NextResponse } from 'next/server'
import { type MeEditResponse, type MeResponse, meEditSchema } from '@kxb/api'
import { emailVerified } from '@/domain/profile/email-verification'
import { readProfileLocale, writeProfileLocale } from '@/domain/profile/locale-queries'
import { fallbackUsername } from '@/domain/profile/username-commands'
import { hasChosenUsername, readUsername } from '@/domain/profile/username-queries'
import { writePasswordForToken } from '@/domain/profile/password-write'
import { writeUsername } from '@/domain/profile/username-write'
import { apiError, bearerToken, requireBearerUser } from '@/lib/mobile/auth'

/**
 * Who the phone is signed in as.
 *
 * The first call the app makes and the only one that needs no space. It exists
 * because a Supabase session on a device carries an id and an address and
 * nothing anybody would recognise: the handle lives in `user_profiles`, the
 * language in `profile_locales`, and both are behind RLS that this token
 * satisfies for its own rows and no others.
 *
 * `chosenName` is the field worth explaining. The signup trigger derives a
 * handle from the address, so everybody has one immediately and a derived name
 * cannot be told from a picked one by looking at it - `chosen_at` is the whole
 * difference, and `hasChosenUsername` is where that is already written down. A
 * phone asking "is this really what you want to be called" needs the stamp, not
 * a guess about the string.
 */
export async function GET(request: Request) {
  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const { user, supabase } = auth

  const [username, chosenName, locale] = await Promise.all([
    readUsername(supabase, user.id),
    hasChosenUsername(supabase, user.id),
    readProfileLocale(supabase, user.id),
  ])

  const body: MeResponse = {
    me: {
      id: user.id,
      // A guest session genuinely has no address. Empty string is not "none".
      email: user.email ?? null,
      username,
      chosenName,
      displayName: username ?? fallbackUsername(user.id),
      isAnonymous: user.is_anonymous === true,
      locale,
      verified: emailVerified(user),
    },
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

/**
 * Change your handle, your password or your language from the phone - the
 * web's `setUsername`, `changePassword` and `chooseLocale`, through the same modules
 * (`username-write.ts`, `password-write.ts`), so a taken handle and a short
 * password are refused with the web's own sentences.
 *
 * A guest session has no account to rename and no password to set; it is
 * refused rather than half-applied.
 */
export async function PATCH(request: Request) {
  const payload = await request.json().catch(() => null)
  const parsed = meEditSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'Nothing to change.')

  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response
  const { user, supabase } = auth

  if (user.is_anonymous) {
    return apiError('blocked', 403, 'A visit has no account to change. Sign up first.')
  }

  if ('username' in parsed.data) {
    const result = await writeUsername(supabase, user.id, parsed.data.username)
    if (!result.ok) {
      // The free handle near a taken one goes into the sentence: the phone has
      // one line to show, and "taken - jane-1 is free" is the useful one.
      const message = result.suggestion ? `${result.error} - "${result.suggestion}" is free.` : result.error
      return apiError('blocked', 409, message)
    }
    const body: MeEditResponse = { username: result.username }
    return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
  }

  if ('locale' in parsed.data) {
    // The web's own write (`chooseLocale` in src/app/i18n/actions.ts), minus the
    // cookie: a phone has none, and keeps its own copy of the choice.
    await writeProfileLocale(supabase, user.id, parsed.data.locale)
    const body: MeEditResponse = { locale: parsed.data.locale }
    return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
  }

  // requireBearerUser has already proven the header holds a live token.
  const token = bearerToken(request) ?? ''
  const result = await writePasswordForToken(supabase, user, token, parsed.data)
  if (!result.ok) return apiError('blocked', 403, result.error)
  const body: MeEditResponse = {}
  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
