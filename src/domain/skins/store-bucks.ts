/**
 * Bucks bought in the App Store or Google Play, into the wallet.
 *
 * The twin of `grantPurchasedBucks`, which does the same for a Stripe session:
 * one `skin_vouchers` row per buck, straight into the wallet, idempotent on the
 * purchase plus a position within it. Kept in its own file rather than grown
 * into `bucks.ts` because the two take different evidence - a Stripe session
 * the webhook was signed for, and a store purchase the server confirmed by
 * asking - and each is easier to read without the other beside it.
 */

import 'server-only'
import { mintPromoCode } from '@/domain/promo/mint'
import type { Client } from '@/es/store'
import type { StorePurchase } from '@/lib/stores'
import { bundleByStoreProduct } from './bucks'

export type StoreGrant =
  | { ok: true; granted: number }
  | { ok: false; reason: 'refused' | 'failed'; message: string }

/**
 * Grant a confirmed store purchase to `userId`.
 *
 * `supabase` must be the service role: nobody may insert their own bucks.
 *
 * The account check is the part that matters for a store and not for Stripe.
 * A Stripe session carries our own metadata, written by our own server. A
 * store transaction is named by an id the *phone* sends, so the question
 * "whose is this?" is answered by the account id the app passed through the
 * store's sheet - which a different account replaying the id cannot forge.
 */
export async function grantStoreBucks(
  supabase: Client,
  userId: string,
  purchase: StorePurchase,
): Promise<StoreGrant> {
  if (purchase.accountId && purchase.accountId !== userId.toLowerCase()) {
    return { ok: false, reason: 'refused', message: 'That purchase belongs to another account.' }
  }

  const bundle = bundleByStoreProduct(purchase.productId)
  if (!bundle) {
    return { ok: false, reason: 'refused', message: 'That is not one of the bundles.' }
  }

  const now = new Date().toISOString()
  const rows = Array.from({ length: bundle.bucks }, (_, index) => ({
    code: mintPromoCode('SKIN'),
    owner_id: userId,
    created_by: userId,
    source: 'purchase' as const,
    store: purchase.store,
    store_transaction_id: purchase.transactionId,
    store_seq: index + 1,
    redeemed_at: now,
  }))

  // One statement: a replay collides on the index and takes the whole batch
  // down, rather than half-granting it.
  const { error } = await supabase.from('skin_vouchers').insert(rows)

  if (error?.code === '23505') return { ok: true, granted: 0 }
  if (error) {
    console.warn(`[bucks] ${purchase.store} grant ${purchase.transactionId} failed: ${error.message}`)
    return { ok: false, reason: 'failed', message: 'The bucks did not reach the wallet. It will be tried again.' }
  }

  return { ok: true, granted: bundle.bucks }
}
