import 'server-only'
import type Stripe from 'stripe'
import type { Client } from '@/es/store'
import { ourPriceIds } from '@/domain/billing/prices'
import { stripe, subscriptionPeriodEnd } from '@/lib/stripe'
import type { EntitlementStatusName } from '@/lib/supabase/types'

/**
 * The mirror of what Stripe is still charging somebody for.
 *
 * Nothing in the product depends on it any more - there are no plans. It is
 * kept because old subscriptions are still being collected, and the billing page
 * has to be able to say so and offer the way out.
 */

/** Stripe statuses that grant seats right now. */
const PAYING_STATUSES = new Set(['active', 'trialing'])

export interface StripeEntitlement {
  customerId: string | null
  seats: number
  status: EntitlementStatusName
  currentPeriodEnd: string | null
  priceId: string | null
  /** Still active, but will not renew. */
  cancelAtPeriodEnd: boolean
}

const NO_SUBSCRIPTION: StripeEntitlement = {
  customerId: null,
  seats: 0,
  status: 'none',
  currentPeriodEnd: null,
  priceId: null,
  cancelAtPeriodEnd: false,
}

/**
 * Ask Stripe what this email is entitled to.
 *
 * Only counts items on the configured price. Counting every item regardless
 * would let an unrelated subscription - a one-off, a different product - silently
 * grant workspaces, which is the kind of billing bug that is only ever found by
 * an accountant.
 */
export async function fetchStripeEntitlement(
  supabase: Client,
  email: string,
): Promise<StripeEntitlement> {
  // Every price we have ever sold, not one: an account can hold an xo space, an
  // xp space and a legacy EUR 20 subscription at the same time, and counting
  // only one of them would under-report the seats of exactly the customers who
  // have paid us the most.
  const priceIds = new Set(await ourPriceIds(supabase))

  const customers = await stripe().customers.list({
    email: email.trim().toLowerCase(),
    limit: 20,
  })

  if (customers.data.length === 0) return NO_SUBSCRIPTION

  let seats = 0
  let latestEnd: number | null = null
  let status: EntitlementStatusName = 'none'
  let customerId: string | null = null
  let matchedPrice: string | null = null
  let cancelAtPeriodEnd = false

  for (const customer of customers.data) {
    // One person can accumulate several customer records - a Checkout session
    // with different email casing is enough - so this sums across all of them
    // rather than trusting the first.
    const subscriptions = await stripe().subscriptions.list({
      customer: customer.id,
      status: 'all',
      limit: 100,
    })

    for (const subscription of subscriptions.data) {
      const matched = matchOurPrices(subscription, priceIds)
      if (matched.quantity === 0) continue

      customerId ??= customer.id
      // The most recently seen of our prices, for the "which plan granted this"
      // readout. With tiers an account can legitimately hold two, so this is a
      // sample rather than the whole truth - the authoritative per-space answer
      // is `subscriptions_read_model.tier`, which is keyed on the space the
      // money was actually spent on.
      matchedPrice = matched.priceId ?? matchedPrice

      if (PAYING_STATUSES.has(subscription.status)) {
        seats += matched.quantity
        const end = subscriptionPeriodEnd(subscription)
        if (end !== null && (latestEnd === null || end > latestEnd)) latestEnd = end
        status = 'active'
        // If any paying subscription is winding down, say so. Someone with two
        // seats cancelling one should see that something is ending.
        if (subscription.cancel_at_period_end) cancelAtPeriodEnd = true
      } else if (status === 'none' || status === 'expired') {
        // Remember the most informative non-paying state, so the UI can say
        // "payment failed" rather than a flat "not subscribed".
        status = mapStatus(subscription.status)
      }
    }
  }

  return {
    customerId,
    seats,
    status,
    currentPeriodEnd: latestEnd ? new Date(latestEnd * 1000).toISOString() : null,
    priceId: matchedPrice,
    cancelAtPeriodEnd,
  }
}

/**
 * Seats this subscription grants on any price of ours, respecting quantity.
 *
 * Was `quantityForPrice`, taking the one price this product used to have. The
 * set is the only change, and it is the change that keeps the rule the original
 * comment argued for: count *our* items and ignore everything else, so an
 * unrelated purchase on the same Stripe account cannot silently grant spaces.
 * Widening it to two prices does not widen it to any price.
 */
function matchOurPrices(
  subscription: Stripe.Subscription,
  priceIds: ReadonlySet<string>,
): { quantity: number; priceId: string | null } {
  let quantity = 0
  let priceId: string | null = null

  for (const item of subscription.items.data) {
    const id = item.price?.id
    if (!id || !priceIds.has(id)) continue
    quantity += item.quantity ?? 1
    priceId ??= id
  }

  return { quantity, priceId }
}

function mapStatus(stripeStatus: Stripe.Subscription.Status): EntitlementStatusName {
  switch (stripeStatus) {
    case 'active':
      return 'active'
    case 'trialing':
      return 'trialing'
    case 'past_due':
    case 'unpaid':
      return 'past_due'
    case 'canceled':
      return 'canceled'
    default:
      return 'expired'
  }
}

/**
 * Refresh one person's cached entitlement from Stripe.
 *
 * Needs a service-role client: `user_entitlements` has no write policy, because
 * a user who could write their own row could grant themselves any number of
 * workspaces.
 */
export async function syncUserEntitlement(
  admin: Client,
  userId: string,
  email: string,
): Promise<StripeEntitlement> {
  const entitlement = await fetchStripeEntitlement(admin, email)

  const { error } = await admin.from('user_entitlements').upsert(
    {
      user_id: userId,
      stripe_customer_id: entitlement.customerId,
      seats: entitlement.seats,
      status: entitlement.status,
      current_period_end: entitlement.currentPeriodEnd,
      price_id: entitlement.priceId,
      cancel_at_period_end: entitlement.cancelAtPeriodEnd,
      synced_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  )

  if (error) {
    throw new Error(`Failed to store entitlement for ${userId}: ${error.message}`)
  }

  return entitlement
}
