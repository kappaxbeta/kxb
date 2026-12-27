import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { signUpSchema, type SignUpResponse } from '@kxb/api'
import { mayRegister } from '@/domain/access/gate'
import { sendVerificationLink } from '@/domain/profile/verification-mail'
import { apiError } from '@/lib/mobile/auth'
import { env } from '@/lib/env'
import type { Database } from '@/lib/supabase/types'

/**
 * Making an account from the phone.
 *
 * The second route under `/api/m` with no bearer check (the first is
 * `/service`), and for the same reason: there is nobody to be yet. What it
 * adds over the app calling the auth server itself is the registration gate.
 * While sign-up is invitation-only the web refuses a stranger *before* an
 * account exists (`signUpWithPassword`), and a phone that went straight to
 * GoTrue walked past that refusal.
 *
 * What it deliberately leaves out from the web form: invite tokens and promo
 * codes. Both arrive on the web as links and cookies, and the phone has no way
 * to carry either into this form yet. An invitation to a *space* still works -
 * it is answered from the spaces screen once signed in.
 *
 * The session is handed back in the body rather than kept. A route has nowhere
 * to keep one and must not try: the client below is built with no storage, and
 * the phone puts the pair into its own Supabase client with `setSession`.
 */
export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = signUpSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'Invalid details.')
  }

  const admission = await mayRegister(parsed.data.email, null)
  if (!admission.ok) return apiError('blocked', 403, admission.error)

  const supabase = createSupabaseClient<Database>(env.supabaseUrl(), env.supabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
  })

  if (error) return apiError('blocked', 400, error.message)

  /*
   * The first confirmation link, sent now so it is already in the inbox when
   * the app's "confirm your address" screen asks for it. Only for an account
   * that was really made (GoTrue hands back an identity-less stand-in for an
   * address that already has one), and never worth failing a sign-up over: the
   * screen has a Resend button.
   */
  if ((data.user?.identities?.length ?? 0) > 0) {
    await sendVerificationLink(parsed.data.email).catch(() => null)
  }

  const body: SignUpResponse = data.session
    ? {
        session: {
          accessToken: data.session.access_token,
          refreshToken: data.session.refresh_token,
        },
        message: null,
      }
    : {
        // Either an installation that asks for a confirmation first, or an
        // address that already has an account - GoTrue answers both the same
        // way on purpose, so neither does this.
        session: null,
        message: 'Check your email to confirm your account, then sign in.',
      }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
