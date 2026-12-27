/** Buying bucks through the App Store or Google Play. See the contract's note. */

import type {
  BucksResponse,
  SpendBucksBody,
  SpendBucksResult,
  StorePurchaseBody,
  StorePurchaseResult,
} from '../contract'
import type { Request } from './core'

export interface BucksApi {
  /** What is for sale, by store product id, and what is in the wallet. */
  bucks(): Promise<BucksResponse>
  /** Hand the server a store purchase to confirm and grant. */
  claimBucks(body: StorePurchaseBody): Promise<StorePurchaseResult>
  /** Spend bucks on a skin. The server reads the price. */
  spendBucks(body: SpendBucksBody): Promise<SpendBucksResult>
}

export function bucksApi(request: Request): BucksApi {
  return {
    bucks: () => request<BucksResponse>('/me/bucks'),
    claimBucks: (body) => request<StorePurchaseResult>('/me/bucks', { method: 'POST', body }),
    spendBucks: (body) =>
      request<SpendBucksResult>('/me/bucks/spend', { method: 'POST', body }),
  }
}
