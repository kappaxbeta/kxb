/**
 * Asking an app store whether a purchase is real - one file per store.
 *
 * Callers write `from '@/lib/stores'` and never learn there are two; adding a
 * third store is a file and a line here.
 */
export { checkAppleTransaction } from './stores/apple'
export { checkGooglePurchase, consumeGooglePurchase } from './stores/google'
export type { StoreCheck, StorePurchase } from './stores/purchase'
