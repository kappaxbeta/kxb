import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { env } from '@/lib/env'
import type { Database } from '@/lib/supabase/types'

/**
 * Sending the "confirm your address" link, for the web and the phone alike.
 *
 * Split out of `email-actions.ts` (a `'use server'` file, which may export only
 * actions) when the phone needed the same mail: its sign-up sends one, and its
 * confirmation screen has a Resend button. One copy, so the mail, the landing
 * page and the refusal sentences cannot drift between the two doors.
 *
 * It is a magic link, and that is not a workaround - it is the only mail
 * GoTrue will send to an address it already considers confirmed. Sign-up
 * confirmations cannot be re-sent because autoconfirm marked every account
 * confirmed at birth (see email-verification.ts), and `resend({ type: 'signup'
 * })` refuses on exactly that ground. Opening it lands on `/auth/confirm`,
 * which is where the verification is recorded.
 *
 * `shouldCreateUser: false`, because the account plainly exists; set anyway so
 * a bug in a caller cannot turn this into a sign-up endpoint.
 */
export async function sendVerificationLink(
  email: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const client = createSupabaseClient<Database>(env.supabaseUrl(), env.supabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })

  const { error } = await client.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${env.appUrl()}/auth/confirm`,
    },
  })

  return error ? { ok: false, error: mailRefusal(error) } : { ok: true }
}

/**
 * Turn a mailer failure into something worth reading.
 *
 * GoTrue answers a tripped limit with "For security purposes, you can only
 * request this after 47 seconds" or "email rate limit exceeded", which are true
 * but arrive looking like a bug. They are not: they are the system working, and
 * the only useful thing to tell somebody is how long to wait.
 *
 * The last branch is the one that earned this its own function. When GoTrue
 * cannot hand the message to an SMTP server at all it answers 500 with a body
 * supabase-js cannot turn into a sentence, and `error.message` arrives as the
 * literal string `{}`. That went straight to the screen: a banner reading
 * "✕ {}", which tells somebody nothing except that the software is broken.
 *
 * So anything without a usable sentence in it becomes one. It deliberately does
 * not blame the reader or suggest a fix they could carry out - a dead mailer is
 * ours to notice, and the honest thing is to say the mail did not go and that
 * trying again is worth a shot.
 */
export function mailRefusal(error: { message?: string; status?: number }): string {
  const message = typeof error.message === 'string' ? error.message.trim() : ''

  if (/after (\d+) seconds?/i.test(message)) {
    return 'That was just sent. Give it a minute before asking for another one.'
  }
  if (/rate limit/i.test(message)) {
    return 'Too many emails have gone out just now. Try again in a little while.'
  }

  /**
   * No sentence to show. Either the body was empty, or it was JSON that carried
   * no message - `{}` being the case actually seen in production - or the
   * server simply failed. None of those are worth printing verbatim.
   */
  const unusable = message === '' || message === '{}' || /^[[{].*[\]}]$/.test(message)
  if (unusable || (error.status ?? 0) >= 500) {
    return 'The email could not be sent just now. Try again in a moment.'
  }

  return message
}
