import { NextResponse } from 'next/server'
import { storePurchaseSchema, type BucksResponse, type StorePurchaseResult } from '@kxb/api'
import { resolveFeatures } from '@/domain/flags/queries'
import { BUCK_BUNDLES } from '@/domain/skins/bucks'
import { grantStoreBucks } from '@/domain/skins/store-bucks'
import { walletCount } from '@/domain/skins/wallet'
import type { Client } from '@/es/store'
import { apiError, requireBearerUser } from '@/lib/mobile/auth'
import { checkAppleTransaction, checkGooglePurchase, consumeGooglePurchase } from '@/lib/stores'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Bucks, bought in the phone app. See the contract's note for the order of
 * things; this file is steps 1 and 4.
 *
 * Only the phone app comes here. The WebView shell sells nothing at all (see
 * `isAppShell`), and the web buys through Stripe in `buck-actions.ts`.
 */

export async function GET(request: Request) {
  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const { user, supabase } = auth
  const [features, bucks] = await Promise.all([
    resolveFeatures(supabase, null),
    walletCount(supabase, user.id),
  ])

  const body: BucksResponse = {
    open: Boolean(features.skin_shop),
    products: BUCK_BUNDLES.map((bundle) => ({ product: bundle.storeProduct, bucks: bundle.bucks })),
    bucks,
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

/**
 * Confirm a store purchase and grant it.
 *
 * Deliberately *not* gated on the shop being open. By the time this is called
 * the store has the money; a shop shut between the sheet opening and the
 * receipt arriving must still deliver what was paid for.
 */
export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = storePurchaseSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'That is not a store purchase.')

  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const { user, supabase } = auth
  const body = parsed.data

  const check =
    body.store === 'apple'
      ? await checkAppleTransaction(body.transactionId)
      : await checkGooglePurchase(body.productId, body.purchaseToken)

  // 503 keeps the transaction unfinished on the phone; 403 lets it go.
  if (!check.ok) return apiError('blocked', check.reason === 'refused' ? 403 : 503, check.message)

  const grant = await grantStoreBucks(createAdminClient() as unknown as Client, user.id, check.purchase)
  if (!grant.ok) return apiError('blocked', grant.reason === 'refused' ? 403 : 503, grant.message)

  if (body.store === 'google') await consumeGooglePurchase(body.productId, body.purchaseToken)

  const result: StorePurchaseResult = {
    granted: grant.granted,
    bucks: await walletCount(supabase, user.id),
  }
  return NextResponse.json(result, { headers: { 'cache-control': 'no-store' } })
}
