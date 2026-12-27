import Link from 'next/link'
import { bucksIn } from '@/domain/billing/bucks'
import { fill } from '@/app/i18n/fill'
import { spacesDict } from '@/app/i18n/spaces'
import { BuckVoucher } from '@/app/tenants/buck-voucher'
import type { NextSpace } from '@/domain/billing/space-price'
import type { Locale } from '@/domain/i18n/locale'

/** What the next space costs, what is in the wallet, and how to get more. */
export function SpacePrice({
  next,
  locale,
}: {
  next: Extract<NextSpace, { kind: 'costs' }>
  locale: Locale
}) {
  const t = spacesDict(locale).price

  return (
    <div className="space-y-2 rounded-lg border border-line px-3 py-2.5 text-sm">
      <p>{fill(t.costs, { price: bucksIn(locale, next.bucks) })}</p>
      <p className="text-ink-muted">{fill(t.held, { bucks: bucksIn(locale, next.held) })}</p>

      {next.held < next.bucks && (
        <>
          <BuckVoucher locale={locale} />
          {/* Bucks are sold for money on that page, and nothing is in the app. */}
          <Link href="/skins" className="not-in-app inline-block text-accent hover:underline">
            {t.getBucks}
          </Link>
        </>
      )}
    </div>
  )
}
