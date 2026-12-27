import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { User } from '@supabase/supabase-js'
import { z } from 'zod'
import type { Client } from '@/es/store'
import { env } from '@/lib/env'
import type { Database } from '@/lib/supabase/types'

/**
 * The password rules, and proving the current one - shared by the web's
 * `setPassword` / `changePassword` (`./password-actions.ts`, where the two
 * authorizations are argued) and the phone's `PATCH /api/m/v1/me`.
 */

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  // The upper bound is bcrypt's, not ours: it silently truncates past 72 bytes,
  // so a longer one would appear to be accepted and then not be what was typed.
  .max(72, 'Password must be at most 72 characters')

/**
 * Is `current` this account's password?
 *
 * Supabase has no "check this password" endpoint, so the check is an actual
 * sign-in - on a throwaway client with no cookie access and no persistence,
 * because the session it mints must not land anywhere and replace the live
 * one. It is discarded the moment it has answered the question.
 */
export async function currentPasswordMatches(email: string, current: string): Promise<boolean> {
  const verifier = createSupabaseClient<Database>(env.supabaseUrl(), env.supabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { error } = await verifier.auth.signInWithPassword({ email, password: current })
  if (error) return false
  await verifier.auth.signOut({ scope: 'local' })
  return true
}

/**
 * Set or replace the password of the account holding `token`, from the phone.
 *
 * One door rather than the web's two, and the branch is the server's own
 * `has_password` rather than anything the app says: an account with a
 * password must prove it (a borrowed phone with a live session is the
 * ordinary takeover), and one without - a Google sign-in, an invited account -
 * has nothing to prove beyond the session.
 *
 * The write is GoTrue's own `PUT /user` with the caller's token, because the
 * bearer client holds an identity in a header and no session object, and
 * `auth.updateUser` will not run without one.
 */
export async function writePasswordForToken(
  supabase: Client,
  user: User,
  token: string,
  change: { password: string; currentPassword?: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = passwordSchema.safeParse(change.password)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid password' }
  }

  // A failure here means we cannot tell. Answering "yes" is the safe way to be
  // wrong: it asks for a current password, which fails honestly.
  const { data: has, error: hasError } = await supabase.rpc('has_password')
  if (hasError || has === true) {
    const current = change.currentPassword ?? ''
    if (!current) return { ok: false, error: 'Enter your current password' }
    if (current === parsed.data) return { ok: false, error: 'That is already your password' }
    if (!user.email) return { ok: false, error: 'This account has no email address to verify against' }
    if (!(await currentPasswordMatches(user.email, current))) {
      return { ok: false, error: 'That is not your current password' }
    }
  }

  const response = await fetch(`${env.supabaseUrl()}/auth/v1/user`, {
    method: 'PUT',
    headers: {
      apikey: env.supabaseAnonKey(),
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ password: parsed.data }),
  })
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { msg?: string; message?: string } | null
    return { ok: false, error: body?.msg ?? body?.message ?? 'That password did not save. Try again.' }
  }
  return { ok: true }
}
