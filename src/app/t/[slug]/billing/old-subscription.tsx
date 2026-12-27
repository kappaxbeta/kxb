'use client'

import { useState, useTransition } from 'react'
import { billingDict } from '@/app/i18n/billing'
import { fill } from '@/app/i18n/fill'
import { useLocale } from '@/app/i18n/locale-context'
import { useRefusal } from '@/app/i18n/use-refusal'
import { cancelSubscription, openBillingPortal } from '@/domain/billing/actions'

/** A subscription bought before plans went away, and still being collected. */
export interface OldSubscriptionView {
  /** When it stops, once it has been cancelled. Null while it still renews. */
  endsOn: string | null
  /** Bought for this space, so it can be cancelled here rather than in Stripe. */
  ofThisSpace: boolean
}

/**
 * The way out of a subscription nobody needs any more.
 *
 * It only ever offers leaving. Nothing here sells, resumes or changes a plan,
 * because there are none.
 */
export function OldSubscription({ slug, old }: { slug: string; old: OldSubscriptionView }) {
  const locale = useLocale()
  const refusal = useRefusal()
  const dict = billingDict(locale)
  const t = dict.old
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function run(action: () => Promise<{ ok: boolean; error?: string } | void>) {
    setError(null)
    startTransition(async () => {
      const result = await action()
      if (result && !result.ok) setError(refusal(result.error ?? dict.somethingWrong))
    })
  }

  return (
    <section className="mt-4 rounded-lg border border-amber-500/60 bg-surface-raised p-5">
      <h2 className="text-sm font-semibold">{t.heading}</h2>
      <p className="mt-2 text-sm text-ink-muted">
        {old.endsOn
          ? fill(t.ends, {
              date: new Date(old.endsOn).toLocaleDateString(locale, {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }),
            })
          : t.body}
      </p>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-500">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-3">
        {old.ofThisSpace && !old.endsOn && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => run(() => cancelSubscription(slug))}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {isPending ? t.cancelling : t.cancel}
          </button>
        )}
        {/* Stripe's portal can sell as well as cancel, so not in the app. */}
        <button
          type="button"
          disabled={isPending}
          onClick={() => run(() => openBillingPortal(slug))}
          className="not-in-app rounded-lg border border-line px-4 py-2 text-sm transition hover:bg-surface disabled:opacity-50"
        >
          {isPending && !old.ofThisSpace ? t.openingStripe : t.manage}
        </button>
      </div>
    </section>
  )
}
