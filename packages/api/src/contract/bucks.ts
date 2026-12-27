/** Buying bucks in the phone app, through the App Store or Google Play. */

import { z } from 'zod'

/**
 * ---------------------------------------------------------------------------
 * Why In-App Purchase, and not Apple Pay or Google Pay
 * ---------------------------------------------------------------------------
 * Bucks buy skins, and a skin is a digital good used inside the app. Both
 * stores require their own billing for those - App Store guideline 3.1.1 and
 * Play's payments policy - and a Stripe sheet with an Apple Pay button on it
 * is exactly what review rejects. The store's own sheet still shows Face ID
 * and the card in the wallet, so to the person buying it looks the same.
 *
 * ---------------------------------------------------------------------------
 * The order of things
 * ---------------------------------------------------------------------------
 * 1. `GET /me/bucks` - which bundles exist, by store product id.
 * 2. The phone asks the store for those products (for the localised price)
 *    and opens the store's sheet, passing the account id through it.
 * 3. The store takes the money and tells the phone.
 * 4. `POST /me/bucks` with the store's id for the purchase. The server asks
 *    the store - never the phone - whether it is real, and grants.
 * 5. Only then does the phone finish the transaction. An unfinished one is
 *    offered again on the next launch, so a crash between 3 and 4 costs
 *    nobody their bucks; the grant is idempotent, so a replay costs nobody
 *    a second grant.
 */

export interface BuckProduct {
  /** The store product id, the same in both consoles: `bucks_3`. */
  product: string
  bucks: number
}

export interface BucksResponse {
  /**
   * Whether anything is for sale. False when the skin shop is shut - the
   * phone then shows the wallet and nothing to buy.
   */
  open: boolean
  products: BuckProduct[]
  /** Unspent bucks in the wallet now. */
  bucks: number
}

export const storePurchaseSchema = z.discriminatedUnion('store', [
  z.object({
    store: z.literal('apple'),
    /** StoreKit's `transactionId` - the id, not the signed blob. */
    transactionId: z.string().min(1).max(64),
  }),
  z.object({
    store: z.literal('google'),
    productId: z.string().min(1).max(64),
    purchaseToken: z.string().min(1).max(4096),
  }),
])

export type StorePurchaseBody = z.infer<typeof storePurchaseSchema>

/**
 * What a confirmed purchase did.
 *
 * `granted` is 0 for a purchase that had already been granted - the replay
 * case - which is a success, and the phone finishes the transaction either way.
 *
 * A refusal is an `ApiError`. Its status says what the phone does with the
 * transaction: **503** means "not now" (the server is not set up, the store
 * did not answer, a payment is pending) - keep it unfinished and try on the
 * next launch. **403** means the store said no - finish it, it will never be
 * granted.
 */
export interface StorePurchaseResult {
  granted: number
  bucks: number
}

/**
 * Spending bucks on a skin: `POST /me/bucks/spend`.
 *
 * The other half of the shop - bucks come in through a store purchase above
 * and go out here. The price is the server's, never the phone's: the body
 * names a skin and nothing else, and a skin already owned is a success that
 * spends nothing.
 */
export const spendBucksSchema = z.object({
  skin: z.string().min(1).max(128),
})

export type SpendBucksBody = z.infer<typeof spendBucksSchema>

export interface SpendBucksResult {
  /** False when the skin was already yours and nothing was spent. */
  spent: boolean
  /** Unspent bucks left in the wallet. */
  bucks: number
}
