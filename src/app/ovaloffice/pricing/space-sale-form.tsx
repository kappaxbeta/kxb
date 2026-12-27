'use client'

import { useState, useTransition } from 'react'
import { ErrorNote } from '@/app/components/error-note'
import type { SpaceSale } from '@/domain/billing/space-price'
import { saveSpaceSale } from '@/domain/billing/space-sale-actions'

export function SpaceSaleForm({ sale }: { sale: SpaceSale }) {
  const [onSale, setOnSale] = useState(sale.onSale)
  // An unreadable row answers 0, which the field would refuse.
  const [bucks, setBucks] = useState(String(sale.bucks || 1))
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [isPending, startTransition] = useTransition()

  function save() {
    setError(null)
    setSaved(false)
    startTransition(async () => {
      const result = await saveSpaceSale({ onSale, bucks: Number(bucks) })
      if (result.ok) setSaved(true)
      else setError(result.error)
    })
  }

  return (
    <form action={save} className="space-y-4 rounded-lg border border-border bg-secondary p-4">
      <label className="flex items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={onSale}
          onChange={(event) => {
            setSaved(false)
            setOnSale(event.target.checked)
          }}
          className="size-4"
        />
        Extra spaces can be bought
      </label>

      <label className="flex items-center gap-3 text-sm">
        <input
          type="number"
          min={1}
          max={50}
          step={1}
          required
          value={bucks}
          disabled={!onSale}
          onChange={(event) => {
            setSaved(false)
            setBucks(event.target.value)
          }}
          className="w-20 rounded border border-border bg-card px-2 py-1 text-sm disabled:opacity-50"
        />
        bucks for each one
      </label>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm transition hover:bg-secondary disabled:opacity-50"
        >
          {isPending ? 'Saving…' : 'Save'}
        </button>
        {saved && <span className="text-sm text-muted-foreground">Saved.</span>}
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}
    </form>
  )
}
