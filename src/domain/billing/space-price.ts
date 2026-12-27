import { type Limit, UNLIMITED, withinLimit } from '@/domain/billing/limits'

/**
 * What this account's next space costs. The rule, without the reading.
 *
 * An account owns one space for nothing and buys every one after it, once, with
 * bucks. Pure, so the arithmetic is reachable by a test; `spaces.ts` fetches
 * the numbers.
 */
export type NextSpace =
  | { kind: 'free' }
  /** `held` is what is in the wallet now, which may be less than `bucks`. */
  | { kind: 'costs'; bucks: number; held: number }
  /** An operator has taken extra spaces off sale. */
  | { kind: 'closed' }

export interface SpaceSale {
  onSale: boolean
  bucks: number
}

export function priceNextSpace(input: {
  /** Spaces this account owns, however they were come by. */
  owned: number
  /** Of those, how many were bought with bucks. */
  bought: number
  /** How many an operator has comped on top. `null` is all of them. */
  comped: Limit
  /** How many an account may own for nothing. One, unless somebody was given more. */
  free: Limit
  sale: SpaceSale
  held: number
}): NextSpace {
  if (input.comped === UNLIMITED) return { kind: 'free' }

  // A bought space does not use up the free one, so somebody who bought a
  // second and gave the first away is back to having a free one to make.
  const unbought = Math.max(0, input.owned - input.bought - input.comped)
  if (withinLimit(unbought, input.free)) return { kind: 'free' }

  if (!input.sale.onSale) return { kind: 'closed' }
  return { kind: 'costs', bucks: input.sale.bucks, held: input.held }
}
