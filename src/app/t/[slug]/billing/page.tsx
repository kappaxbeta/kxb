import type { Metadata } from 'next'
import { BillingPanel } from '@/app/t/[slug]/billing/billing-panel'
import { readOldSubscription } from '@/domain/billing/old-subscription'
import { listPaymentsForEmail } from '@/domain/billing/queries'
import { readSpaceSale } from '@/domain/billing/spaces'
import { mayRedeem } from '@/domain/promo/redeem'
import { requireTenant } from '@/lib/tenant'
import { billingDict } from '@/app/i18n/billing'
import { readLocale } from '@/app/i18n/preference'

/** The tab. `generateMetadata`, because a static export cannot be two languages. */
export async function generateMetadata(): Promise<Metadata> {
  return { title: billingDict(await readLocale()).title }
}

export const dynamic = 'force-dynamic'

export default async function BillingPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const context = await requireTenant(slug)
  const { supabase, user, tenant } = context

  if (tenant.role !== 'owner') {
    return <>{billingDict(await readLocale()).goToDashboard}</>
  }

  const [payments, sale, old, canRedeem] = await Promise.all([
    // Straight from Stripe rather than our log: this has to agree with their
    // bank statement.
    user.email ? listPaymentsForEmail(user.email) : Promise.resolve([]),
    readSpaceSale(supabase),
    readOldSubscription(supabase, user.id, context.subscription),
    mayRedeem(supabase, user.id),
  ])

  return (
    <BillingPanel
      slug={slug}
      tenantId={tenant.id}
      sale={sale}
      old={old}
      payments={payments}
      canRedeem={canRedeem}
    />
  )
}
