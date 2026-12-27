'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { attempt } from '@/app/components/connection'
import { ErrorNote } from '@/app/components/error-note'
import type { WorkspaceDict } from '@/app/i18n/workspace'
import { retireBlueprint } from '@/domain/thingiverse/actions'

/**
 * Throw the blueprint away, from the bench it is open on.
 *
 * Two presses, because retiring is one-way: nothing brings a blueprint back.
 */
export function DeleteBlueprint({
  slug,
  id,
  t,
}: {
  slug: string
  id: string
  t: WorkspaceDict['thingiverse']['composer']
}) {
  const router = useRouter()
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  const remove = () =>
    start(async () => {
      setError(null)
      const result = await attempt(() => retireBlueprint(slug, id))
      if (result.ok) router.push(`/t/${slug}/browse`)
      else setError(result.error ?? 'Refused')
    })

  const danger =
    'rounded-lg border border-red-400/40 px-3 py-1.5 text-xs text-red-300 transition hover:bg-red-500/10 disabled:opacity-40'

  return (
    <section className="space-y-2 border-t border-line/50 pt-4">
      {asking ? (
        <>
          <p className="text-xs text-ink-muted">{t.deleteSure}</p>
          <div className="flex gap-2">
            <button type="button" disabled={pending} onClick={remove} className={danger}>
              {pending ? t.deleting : t.deleteYes}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setAsking(false)}
              className="rounded-lg border border-line/60 px-3 py-1.5 text-xs text-ink transition hover:bg-surface-raised"
            >
              {t.deleteNo}
            </button>
          </div>
        </>
      ) : (
        <button type="button" onClick={() => setAsking(true)} className={danger}>
          {t.deleteBlueprint}
        </button>
      )}
      <ErrorNote>{error}</ErrorNote>
    </section>
  )
}
