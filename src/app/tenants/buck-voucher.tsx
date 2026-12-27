'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { spacesDict } from '@/app/i18n/spaces'
import { refusalIn } from '@/app/i18n/refusals'
import type { Locale } from '@/domain/i18n/locale'
import { redeemSkinVoucher } from '@/domain/skins/actions'

/**
 * A voucher, typed in where its bucks are about to be spent.
 *
 * The same redemption the skin shop does. It is here because somebody handed a
 * voucher for a space should not have to find the shop first.
 */
export function BuckVoucher({ locale }: { locale: Locale }) {
  const router = useRouter()
  const t = spacesDict(locale).price
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function redeem() {
    if (!code.trim() || isPending) return
    setError(null)
    startTransition(async () => {
      const result = await redeemSkinVoucher(code)
      if (!result.ok) {
        setError(refusalIn(locale)(result.error))
        return
      }
      setCode('')
      // The wallet is counted on the server, and the button above is waiting on it.
      router.refresh()
    })
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(event) => setCode(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return
            // Inside the create form, where Enter would otherwise submit that.
            event.preventDefault()
            redeem()
          }}
          aria-label={t.voucher}
          placeholder={t.voucher}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          className="w-full rounded-lg border border-line bg-surface-raised px-3 py-2 font-mono text-sm uppercase outline-none placeholder:normal-case focus:border-accent"
        />
        <button
          type="button"
          onClick={redeem}
          disabled={!code.trim() || isPending}
          className="shrink-0 rounded-lg border border-line px-4 py-2 text-sm transition hover:bg-surface disabled:opacity-50"
        >
          {t.redeem}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-500">
          {error}
        </p>
      )}
    </div>
  )
}
