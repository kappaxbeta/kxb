import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { User } from '@supabase/supabase-js'
import { env } from '@/lib/env'

/**
 * "Type your password to delete the account" - the phone's second lock.
 *
 * A tester asked for it, and it is the ordinary thing for an app to do: the
 * confirm alert proves somebody meant to press the button, the password proves
 * it was the account's own person and not whoever picked up an unlocked phone.
 *
 * ---------------------------------------------------------------------------
 * Asked of a session that signed in with one, not of an account that has one
 * ---------------------------------------------------------------------------
 * The obvious test - "does `auth.users` hold a password hash" - is wrong. GoTrue
 * gives an account made through the web's mail link, an invitation or the
 * admin API a random password of its own, so the hash is there and nobody
 * knows it. Asking those people would be a delete button they cannot press,
 * which is why the web's panel asks for a typed word instead (`actions.ts`).
 *
 * What is true is how *this* session started. The access token says so in its
 * `amr` claim, carried through every refresh: `password` when somebody typed
 * one at the sign-in screen, `oauth` for Google and Apple, `otp` / `magiclink`
 * for the mail link. A person who signed in with a password knows it; anybody
 * else confirms with the phone's alert alone.
 */

interface AmrEntry {
  method?: string
}

/**
 * Did the session behind this access token begin with a password?
 *
 * Only called on a token `requireBearerUser` has already had the auth server
 * accept, so the signature is not checked again here - this reads one claim
 * from a token known to be genuine. A token that does not parse says no, which
 * is the alert-only behaviour from before the password was asked.
 */
export function signedInWithPassword(token: string): boolean {
  try {
    const [, payload] = token.split('.')
    const claims = JSON.parse(Buffer.from(payload ?? '', 'base64url').toString('utf8')) as {
      amr?: AmrEntry[]
    }
    return Array.isArray(claims.amr) && claims.amr.some((entry) => entry?.method === 'password')
  } catch {
    return false
  }
}

/**
 * Is this the account's password? Asked of the auth server, the only thing
 * that knows.
 *
 * A sign-in on a throwaway client, so the hash is compared by GoTrue and with
 * GoTrue's own rate limit on guessing. The session that sign-in makes is
 * signed out at once: a close that is then refused (a space still to hand
 * over) must not leave an extra live session behind it.
 */
export async function passwordMatches(user: User, password: string): Promise<boolean> {
  if (!user.email || !password) return false
  const probe = createSupabaseClient(env.supabaseUrl(), env.supabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data, error } = await probe.auth.signInWithPassword({ email: user.email, password })
  if (error || data.user?.id !== user.id) return false
  await probe.auth.signOut({ scope: 'local' }).catch(() => undefined)
  return true
}
