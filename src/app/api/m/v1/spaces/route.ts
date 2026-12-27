import { NextResponse } from 'next/server'
import { newSpaceSchema, type SpacesResponse } from '@kxb/api'
import { readNextSpace } from '@/domain/billing/spaces'
import { makeSpace } from '@/domain/tenants/create'
import { rememberQuote, takeQuote } from '@/domain/tenants/quote'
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

  const [spaces, next] = await Promise.all([
    listMyTenants(auth.supabase, auth.user.id),
    // The same answer `makeSpace` charges by, so the app can print the price
    // above its button rather than learn it from a refusal. A price that could
    // not be read is left out: the list is what this screen is for.
    auth.user.is_anonymous
      ? undefined
      : readNextSpace(auth.supabase, auth.user.id).catch(() => undefined),
  ])

  const body: SpacesResponse = { spaces, ...(next ? { next } : {}) }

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

  // An app that printed the price sends it, and that press is the yes. Version
  // 1.0.0 was never shown one: if its last press was answered with a price,
  // this press is the yes to that. `makeSpace` checks either against the price
  // today, so an out-of-date one buys nothing.
  const { slug } = parsed.data
  const bucks = parsed.data.bucks ?? (await takeQuote(auth.user.id, slug))
  const made = await makeSpace(auth.supabase, auth.user, { ...parsed.data, bucks })

  if (!made.ok && made.price !== undefined) {
    await rememberQuote(auth.user.id, slug, made.price)
    return apiError('blocked', 403, `${made.error} Press the button again to buy it.`)
  }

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
