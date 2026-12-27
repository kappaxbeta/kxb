'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { syncUserEntitlement } from '@/domain/billing/entitlement'
import type { Client } from '@/es/store'
import { isAppShell, NOT_FOR_SALE_IN_APP } from '@/lib/app-shell'
import { env } from '@/lib/env'
import { stripe } from '@/lib/stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { hasRole, requireTenant } from '@/lib/tenant'

/**
 * Leaving a subscription.
 *
 * Nothing here sells one: there are no plans. What is left is the way out for
 * somebody still being charged for an old one. Neither action writes a payment
 * fact into our log - Stripe does that through the webhook, which is signed.
 */

export type ActionResult = { ok: false; error: string }

/**
 * Send an owner to Stripe's portal, where their old subscription can be ended.
 *
 * The space's own customer first, then the account's: a subscription set up by
 * hand in the Stripe dashboard only ever appears on the second.
 */
export async function openBillingPortal(slug: string): Promise<ActionResult | never> {
  // Stripe's portal can sell as well as cancel, and nothing is sold in the app.
  if (await isAppShell()) return { ok: false, error: NOT_FOR_SALE_IN_APP }

  const context = await requireTenant(slug)
  const { supabase, tenant, user } = context

  if (!hasRole(context, ['owner'])) {
    return { ok: false, error: 'Only an owner can manage billing' }
  }

  const [space, account] = await Promise.all([
    supabase
      .from('subscriptions_read_model')
      .select('stripe_customer_id')
      .eq('tenant_id', tenant.id)
      .maybeSingle(),
    supabase
      .from('user_entitlements')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .maybeSingle(),
  ])

  const customer = space.data?.stripe_customer_id ?? account.data?.stripe_customer_id
  if (!customer) return { ok: false, error: 'This space has no subscription' }

  const session = await stripe().billingPortal.sessions.create({
    customer,
    return_url: `${env.appUrl()}/t/${slug}/billing`,
  })

  redirect(session.url)
}

/**
 * Stop this space's subscription renewing.
 *
 * `cancel_at_period_end` rather than deleting it, and only the subscription on
 * this tenant's own row - an account can hold several, and "cancel" on one
 * space's page must not mean cancelling the others.
 */
export async function cancelSubscription(slug: string): Promise<ActionResult | { ok: true }> {
  const context = await requireTenant(slug)
  const { user } = context

  if (!hasRole(context, ['owner'])) {
    return { ok: false, error: 'Only an owner can manage billing' }
  }

  const { data } = await context.supabase
    .from('subscriptions_read_model')
    .select('stripe_subscription_id')
    .eq('tenant_id', context.tenant.id)
    .in('status', ['pending', 'active', 'past_due'])
    .maybeSingle()

  if (!data?.stripe_subscription_id) {
    return { ok: false, error: 'This space has no subscription' }
  }

  try {
    await stripe().subscriptions.update(data.stripe_subscription_id, {
      cancel_at_period_end: true,
    })

    // The mirror too, or it reads as still renewing until tonight's job.
    if (user.email) {
      await syncUserEntitlement(
        createAdminClient() as unknown as Client,
        user.id,
        user.email,
      )
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error'
    return { ok: false, error: `Stripe refused the change: ${message}` }
  }

  revalidatePath(`/t/${slug}/billing`)
  return { ok: true }
}
