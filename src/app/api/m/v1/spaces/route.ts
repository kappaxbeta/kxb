import { NextResponse } from 'next/server'
import { newSpaceSchema, type SpacesResponse } from '@kxb/api'
import { makeSpace } from '@/domain/tenants/create'
import { listMyTenants } from '@/domain/tenants/queries'
import { apiError, requireBearerUser } from '@/lib/mobile/auth'

/**
 * Every space this account belongs to - the app's first screen.
 *
 * The same query the web picker runs, including its one known inaccuracy: a
 * comped space reads as its underlying tier here and as the granted one once
 * you are inside it, because resolving a promo grant would be a round trip per
 * row on the one screen that exists to list them all. That trade is argued
 * where the query lives; it is not re-decided here.
 *
 * A guest sees nothing. Their standing is a `tenant_guests` row rather than a
 * membership, so this returns an empty list for them - which is correct and is
 * what the app draws: a guest arrives by link, into one space, and has no
 * shelf of them.
 */
export async function GET(request: Request) {
  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  // The app can print the price of the next space here. This version has plans
  // instead of a price, so `next` is left out and the app asks nothing.
  const body: SpacesResponse = { spaces: await listMyTenants(auth.supabase, auth.user.id) }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

/**
 * Making one.
 *
 * The app used to say spaces were made on the website, and that was a
 * defensible line right up until somebody wanted to start one from a phone. It
 * is not a hard thing to do - a name and a URL - and everything that decides
 * whether it may happen is a decision the server makes anyway.
 *
 * Which is the whole of this handler: `makeSpace` is the same function the web
 * form calls, so the visitor-pass refusal, what it costs, the slug claimed
 * before the events and released if the command fails all behave identically.
 * What is not shared is what happens next - the web redirects into the new
 * space, and a phone gets the slug and navigates itself.
 *
 * 201 with the slug rather than the whole space: the app asks for it the same
 * way it asks for any other, so there is one shape of "a space" on the wire and
 * not a second one that only exists at creation.
 */
export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = newSpaceSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'Give it a name and a URL.')
  }

  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  // `bucks` is what the app would pay for an extra space. Spaces are not bought
  // one by one in this version, so it is not read.
  const { name, slug } = parsed.data
  const made = await makeSpace(auth.supabase, auth.user, { name, slug })

  /**
   * Every refusal is a sentence written for a person - a taken URL, a visitor
   * pass, one space too many for this account. All of them are 403 and all are
   * shown as written, because the one thing a phone must not do here is invent
   * its own explanation for why a space could not be made.
   */
  if (!made.ok) return apiError('blocked', 403, made.error)

  return NextResponse.json(
    { slug: made.slug },
    { status: 201, headers: { 'cache-control': 'no-store' } },
  )
}
