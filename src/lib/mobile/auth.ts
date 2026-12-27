import 'server-only'
import type { User } from '@supabase/supabase-js'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { API_ERRORS, type ApiErrorBody } from '@kxb/api'
import type { Client } from '@/es/store'
import { env } from '@/lib/env'
import type { Database } from '@/lib/supabase/types'
import { resolveTenant, type TenantContext, type TenantOptions } from '@/lib/tenant'

/**
 * The other front door: a bearer token instead of a cookie.
 *
 * ---------------------------------------------------------------------------
 * Why this exists at all
 * ---------------------------------------------------------------------------
 * Everything else in the app authenticates by cookie, because everything else
 * in the app is a browser that Next.js is rendering into. A native app is
 * neither: it holds a Supabase session in the phone's own storage, it has no
 * cookie jar we control, and it talks to `/api/m/v1` over plain HTTP.
 *
 * So the token arrives in `Authorization: Bearer <access token>` and this file
 * turns it into the same two things the cookie path produces - a `User` and an
 * RLS-scoped `Client` - after which nothing downstream can tell the difference.
 * That is the property worth protecting: `resolveTenant` runs the membership,
 * guest, billing, tier and flag rules once, for both doors, and the routes here
 * reuse the same queries and the same commands as the pages.
 *
 * ---------------------------------------------------------------------------
 * Verified, not decoded
 * ---------------------------------------------------------------------------
 * `auth.getUser(token)` asks the auth server, exactly as `getUser()` does for a
 * cookie session, and for the reason written on `src/lib/supabase/server.ts`:
 * a JWT this process merely *decoded* is a claim, not an answer. It costs a
 * round trip per request and it is the round trip that makes the rest of the
 * request safe. Production signs with ES256 and has no shared secret to verify
 * against locally anyway.
 *
 * ---------------------------------------------------------------------------
 * Refusals are statuses, never redirects
 * ---------------------------------------------------------------------------
 * `requireTenant` answers a missing space with `notFound()` and a lapsed guest
 * with a `redirect()`. Both are wrong here, and the second is actively
 * dangerous: a redirect is a 307, most HTTP clients follow it by default, and
 * the phone would receive a login *page* with a 200 in front of it and report
 * success. `src/app/api/renders/auth.ts` wrote that failure mode down first.
 *
 * So: 401 means "say who you are", 404 means "there is nothing here for you",
 * and a refused guest is deliberately indistinguishable from a space that does
 * not exist - the same line `requireTenant` draws, for the same reason.
 */

export type BearerFailure = { ok: false; response: NextResponse<ApiErrorBody> }

export type BearerUser = { ok: true; user: User; supabase: Client } | BearerFailure

export type BearerTenant = { ok: true; context: TenantContext } | BearerFailure

/** The refusal shape every route in `/api/m` answers with. One body, one place. */
export function apiError(
  code: keyof typeof API_ERRORS,
  status: number,
  message: string,
  timeout?: { until: string; reason: string | null },
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    { error: { code: API_ERRORS[code], message, ...(timeout ? { timeout } : {}) } },
    {
      status,
      // Nothing behind this door is cacheable by anything between here and the
      // phone: every answer is scoped to one person's standing in one space.
      headers: { 'cache-control': 'no-store' },
    },
  )
}

/**
 * The token, or null.
 *
 * Only the header is read. A token in a query string is a token in an access
 * log, a proxy cache and a screenshot - see the note the guest-access audit
 * left on tokens in logs - and the phone has no reason to put it there.
 */
export function bearerToken(request: Request): string | null {
  const header = request.headers.get('authorization')
  if (!header) return null

  const [scheme, ...rest] = header.split(' ')
  if (!scheme || scheme.toLowerCase() !== 'bearer') return null

  const token = rest.join(' ').trim()
  return token.length > 0 ? token : null
}

/**
 * A Supabase client that acts as whoever holds this token.
 *
 * The anon key is the API key and the bearer token is the identity, which is
 * how PostgREST wants it: RLS sees `auth.uid()` from the JWT, so every policy
 * in the database applies to this client exactly as it applies to a browser's.
 * There is no service role anywhere in this file on purpose - a route that
 * bypassed RLS would be a second, weaker copy of every policy.
 *
 * Never hoisted to a module-level singleton, for the same reason the cookie
 * client is not: it carries one person's identity.
 */
export function clientForToken(token: string): Client {
  return createSupabaseClient<Database>(env.supabaseUrl(), env.supabaseAnonKey(), {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      // A route handler has no URL fragment to detect a session in, and asking
      // for one on the server is how you get a client that touches storage
      // that does not exist.
      detectSessionInUrl: false,
    },
  })
}

/** "Is anybody holding a live token", in a shape a route can return. */
export async function requireBearerUser(request: Request): Promise<BearerUser> {
  const token = bearerToken(request)
  if (!token) {
    return {
      ok: false,
      response: apiError(
        'unauthorized',
        401,
        'Send a Supabase access token as `Authorization: Bearer <token>`.',
      ),
    }
  }

  const supabase = clientForToken(token)
  const { data, error } = await supabase.auth.getUser(token)

  if (error || !data.user) {
    /**
     * Expired and forged look the same from here, and the app treats them the
     * same: refresh once, then sign out. Saying which it was would tell
     * somebody probing tokens when they had guessed a real one.
     */
    return {
      ok: false,
      response: apiError('unauthorized', 401, 'That session is not valid any more.'),
    }
  }

  return { ok: true, user: data.user, supabase }
}

/**
 * The space, for a bearer caller. The API's `requireTenant`.
 *
 * `guests: true` by default, unlike the page guard, and the difference is
 * deliberate rather than lax: every surface the native app has today - the
 * roster, the rooms, the conversation - is one a guest can already see in the
 * browser, and a route that wants more says so with `{ guests: false }`. The
 * gates that decide what a guest may *write* are asked inside the domain, where
 * they are asked for the web too.
 */
export async function requireBearerTenant(
  request: Request,
  slug: string,
  options: TenantOptions = { guests: true },
): Promise<BearerTenant> {
  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth

  const resolved = await resolveTenant(auth.supabase, auth.user, slug, options)

  if (!resolved.ok) {
    if (resolved.reason === 'visit-ended') {
      // The one refusal with something specific to say. A guest link ends by
      // design, and an app that showed "not found" for the afternoon running
      // out would be describing a bug that is not there.
      return {
        ok: false,
        response: apiError('visitEnded', 403, 'That visit has ended.'),
      }
    }

    if (resolved.reason === 'timed-out') {
      // The phone draws its own banner from `timeout`; the sentence is for
      // anything that only reads the message.
      return {
        ok: false,
        response: apiError('timedOut', 403, 'You are timed out of this space for now.', resolved.timeout),
      }
    }

    return { ok: false, response: apiError('notFound', 404, 'No such space.') }
  }

  /**
   * The one place the `mobile_api` flag is asked, which is what makes it a
   * door rather than a convention: every space-scoped route resolves its
   * tenant here, so a route that forgot to check would still be checked.
   *
   * After `resolveTenant` and not before, deliberately - the flag is a fact
   * about a space, so a caller with no standing in one still gets the same
   * 404 they always got, and cannot use the refusal to learn which spaces
   * have the app switched on.
   *
   * `blocked` and not `notFound`: the shelf at `/api/m/v1/spaces` lists every
   * space this account belongs to, flag or no flag, because it has no tenant
   * context to ask. A space the phone was just shown answering "no such
   * space" would be describing a bug that is not there; "understood and
   * refused" is the truth, and the sentence is written to be shown.
   */
  if (!resolved.context.features.mobile_api) {
    return {
      ok: false,
      response: apiError('blocked', 403, 'This space cannot be used from the app yet.'),
    }
  }

  return { ok: true, context: resolved.context }
}
