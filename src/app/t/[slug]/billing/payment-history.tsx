'use client'

import { billingDict } from '@/app/i18n/billing'
import { useLocale } from '@/app/i18n/locale-context'
import type { PaymentView } from '@/domain/billing/queries'

const PAYMENT_TONE: Record<string, string> = {
  paid: 'text-emerald-600',
  open: 'text-amber-600',
  uncollectible: 'text-red-500',
  void: 'text-ink-muted',
}

/**
 * Every invoice Stripe has for this email, newest first.
 *
 * Deliberately shows non-paid rows too. An `open` invoice is the thing a
 * customer needs to see when they are wondering why the workspace went
 * read-only, and hiding anything that is not a clean payment turns this from a
 * record into marketing.
 */
export function PaymentHistory({ payments }: { payments: PaymentView[] }) {
  const locale = useLocale()
  const t = billingDict(locale).payments

  if (payments.length === 0) {
    return (
      <section className="rounded-lg border border-line bg-surface-raised p-5">
        <p className="text-sm text-ink-muted">
          {t.empty}
        </p>
      </section>
    )
  }

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-surface-raised">
      <ul className="divide-y divide-line">
        {payments.map((payment) => (
          <li key={payment.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span className="font-mono text-xs text-ink-muted">
              {new Date(payment.paidAt).toLocaleDateString(locale)}
            </span>
            <span className="text-sm font-medium">
              {/*
                Formatted in the reader's locale, which moves the symbol and the
                separators: €12.00 in English, 12,00 € in German. The currency
                itself is Stripe's and is never guessed at.
              */}
              {new Intl.NumberFormat(locale, {
                style: 'currency',
                currency: payment.currency.toUpperCase(),
              }).format(payment.amountCents / 100)}
            </span>
            <span
              className={`text-xs ${PAYMENT_TONE[payment.status] ?? 'text-ink-muted'}`}
            >
              {payment.status}
            </span>
            {payment.number && (
              <span className="font-mono text-xs text-ink-muted">{payment.number}</span>
            )}
            <span className="ml-auto flex gap-3 text-xs">
              {payment.invoiceUrl && (
                <a
                  href={payment.invoiceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent hover:underline"
                >
                  {t.receipt}
                </a>
              )}
              {payment.pdfUrl && (
                <a
                  href={payment.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-ink-muted hover:text-ink hover:underline"
                >
                  {t.pdf}
                </a>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
