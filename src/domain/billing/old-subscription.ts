import 'server-only'
import type { SubscriptionView } from '@/domain/billing/queries'
import type { Client } from '@/es/store'

/**
 * A subscription from when there were plans, if one is still being collected.
 *
 * Two places to look: the space's own row, and the account-level mirror, which
 * is the only record of somebody set up by hand in the Stripe dashboard.
 */
export async function readOldSubscription(
  supabase: Client,
  userId: string,
  subscription: SubscriptionView,
): Promise<{ endsOn: string | null; ofThisSpace: boolean } | null> {
  const ofThisSpace = ['pending', 'active', 'past_due'].includes(subscription.status)

  const { data } = await supabase
    .from('user_entitlements')
    .select('status, current_period_end, cancel_at_period_end')
    .eq('user_id', userId)
    .in('status', ['active', 'trialing', 'past_due'])
    .maybeSingle()

  if (!ofThisSpace && !data) return null

  // The mirror is the only half that hears about a cancellation; the space's
  // row learns of it when the subscription finally ends.
  return {
    endsOn: data?.cancel_at_period_end ? data.current_period_end : null,
    ofThisSpace,
  }
}
