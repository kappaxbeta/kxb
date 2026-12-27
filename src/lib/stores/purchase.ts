/**
 * A store purchase the server has confirmed with the store itself.
 *
 * The one shape both stores are reduced to, so the grant downstream does not
 * learn that Apple calls it a transaction and Google an order.
 */
export interface StorePurchase {
  store: 'apple' | 'google'
  /** The store's own id for this purchase - the idempotency key. */
  transactionId: string
  productId: string
  /**
   * Who the phone said was buying, carried *through the store*: Apple's
   * `appAccountToken`, Google's `obfuscatedExternalAccountId`. The app sets
   * both to the account's id when it opens the sheet, which makes a receipt
   * useless to anybody else who gets hold of its id.
   */
  accountId: string | null
}

export type StoreCheck =
  | { ok: true; purchase: StorePurchase }
  | {
      ok: false
      /**
       * `unconfigured` and `unavailable` are ours and are worth retrying later;
       * `refused` is the store saying no, and is not.
       */
      reason: 'unconfigured' | 'unavailable' | 'refused'
      message: string
    }
