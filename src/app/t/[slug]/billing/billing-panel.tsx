'use client'

import Link from 'next/link'
import { useState } from 'react'
import { RedeemCode } from '@/app/components/redeem-code'
import { billingDict } from '@/app/i18n/billing'
import { bucksIn } from '@/domain/billing/bucks'
import { fill } from '@/app/i18n/fill'
import { useLocale } from '@/app/i18n/locale-context'
import { OldSubscription, type OldSubscriptionView } from '@/app/t/[slug]/billing/old-subscription'
import { PaymentHistory } from '@/app/t/[slug]/billing/payment-history'
import type { PaymentView } from '@/domain/billing/queries'
import type { SpaceSale } from '@/domain/billing/space-price'

/**
 * What a space costs, and what has been charged.
 *
 * Mostly a page that says "nothing". It keeps the payment history because
 * somebody's invoices do not stop being theirs when the plans go away.
 */
export function BillingPanel({
  slug,
  tenantId,
  sale,
  old,
  payments,
  canRedeem,
}: {
  slug: string
  /** Recorded against a redemption made from here. Provenance, not scope. */
  tenantId: string
  sale: SpaceSale
  old: OldSubscriptionView | null
  payments: PaymentView[]
  /** Whether a promo code would still get this account anywhere. */
  canRedeem: boolean
}) {
  const locale = useLocale()
  const t = billingDict(locale)
  const [tab, setTab] = useState<'status' | 'history'>('status')

  return (
    <div className="max-w-2xl">
      <div
        role="tablist"
        aria-label={t.title}
        className="mb-4 flex gap-1 rounded-lg border border-line p-1"
      >
        <BillingTab
          active={tab === 'status'}
          onClick={() => setTab('status')}
          label={t.tabs.status}
        />
        <BillingTab
          active={tab === 'history'}
          onClick={() => setTab('history')}
          label={
            t.tabs.history +
            (payments.length > 0 ? fill(t.historyCount, { n: payments.length }) : '')
          }
        />
      </div>

      {tab === 'history' ? (
        <PaymentHistory payments={payments} />
      ) : (
        <>
          <section className="rounded-lg border border-line bg-surface-raised p-5">
            <h2 className="text-sm font-semibold">{t.space.heading}</h2>
            <p className="mt-2 text-sm text-ink-muted">
              {t.space.body}{' '}
              {sale.onSale
                ? fill(t.space.another, { price: bucksIn(locale, sale.bucks) })
                : t.space.closed}
            </p>
            <Link
              href="/tenants"
              className="mt-4 inline-block rounded-lg border border-line px-4 py-2 text-sm transition hover:bg-surface"
            >
              {t.space.yours}
            </Link>

            {canRedeem && (
              <div className="mt-4 border-t border-line pt-4">
                <RedeemCode source="space" slug={slug} tenantId={tenantId} />
              </div>
            )}
          </section>

          {old && <OldSubscription slug={slug} old={old} />}
        </>
      )}

      <p className="mt-6 text-xs text-ink-muted">{t.stripeNote}</p>
    </div>
  )
}

function BillingTab({
  active,
  onClick,
  label,
}: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`flex-1 rounded-md px-3 py-1.5 text-sm transition ${
        active ? 'bg-surface-raised font-medium' : 'text-ink-muted hover:text-ink'
      }`}
    >
      {label}
    </button>
  )
}
