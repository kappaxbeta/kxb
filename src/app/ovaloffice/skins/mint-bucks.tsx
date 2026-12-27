'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { mintSkinVouchers } from '@/domain/skins/actions'
import { ErrorNote } from '@/app/components/error-note'

/**
 * Making a voucher: how many bucks it is worth, and how many of them.
 *
 * Above the shelf rather than beside the log it writes to, because the shelf is
 * a dozen open-ended cards and a form underneath it is a form nobody finds.
 *
 * The fresh codes stay on screen as selectable text rather than a toast: they
 * are bearer codes, and the next thing anybody does with one is paste it.
 */

const BUTTON =
  'rounded-lg border border-border px-3 py-1.5 text-xs transition hover:bg-secondary disabled:opacity-50'

const FIELD = 'rounded-lg border border-border bg-card px-2 py-1.5 text-sm'

export function MintBucks() {
  const router = useRouter()
  const [minted, setMinted] = useState<{ codes: string[]; bucks: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function mint(formData: FormData) {
    const bucks = Number(formData.get('bucks') ?? 1)
    setError(null)
    startTransition(async () => {
      const result = await mintSkinVouchers(Number(formData.get('count') ?? 1), bucks)
      if (result.ok) {
        setMinted({ codes: result.codes, bucks })
        router.refresh()
      } else {
        setError(result.error)
      }
    })
  }

  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold">Create a bucks voucher</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          A code somebody types in the skin shop to get the bucks. It works once,
          for whoever types it first.
        </p>
      </div>

      <form action={mint} className="flex flex-wrap items-end gap-2">
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">Bucks per code</span>
          <input
            name="bucks"
            type="number"
            min="1"
            max="50"
            required
            defaultValue="1"
            className={`${FIELD} block w-28`}
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">How many codes</span>
          <input
            name="count"
            type="number"
            min="1"
            max="50"
            required
            defaultValue="1"
            className={`${FIELD} block w-28`}
          />
        </label>
        <button type="submit" disabled={isPending} className={BUTTON}>
          {isPending ? 'Creating…' : 'Create voucher'}
        </button>
      </form>

      <ErrorNote>{error}</ErrorNote>

      {minted && (
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">
            Worth {minted.bucks} {minted.bucks === 1 ? 'buck' : 'bucks'}
            {minted.codes.length > 1 && ' each'}. Copy and send:
          </p>
          <p className="mt-2 select-all font-mono text-sm leading-relaxed">
            {minted.codes.join('  ')}
          </p>
        </div>
      )}
    </section>
  )
}
