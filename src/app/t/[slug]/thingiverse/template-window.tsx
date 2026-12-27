'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { CoinPrice } from '@/app/components/coin-price'
import { ErrorNote } from '@/app/components/error-note'
import type { WorkspaceDict } from '@/app/i18n/workspace'
import { thumbnailFor } from '@/domain/thingiverse/models'
import { searchStarters } from '@/domain/thingiverse/starter-search'
import { STARTER_SETS, TEMPLATES, type Starter } from '@/domain/thingiverse/starters'

/**
 * Things we already made, to take one at a time.
 *
 * The templates by default, which are few and picked by hand. With `sets`, every
 * ready-made thing there is, searchable and by set.
 *
 * What pressing one *does* is the caller's: the hub makes a new blueprint of it,
 * the workbench puts it in the blueprint already open. `onUse` answers with a
 * refusal to show, or nothing.
 */
export function TemplateWindow({
  sets,
  price = 0,
  onUse,
  onClose,
  t,
}: {
  /** Look through the sets instead: one by id, or `'all'`. */
  sets?: string
  /** What taking one costs, in coins. Zero draws nothing. */
  price?: number
  onUse: (starter: Starter) => Promise<string | null>
  onClose: () => void
  t: WorkspaceDict['thingiverse']['templates']
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [only, setOnly] = useState<string | null>(sets === 'all' ? null : (sets ?? null))
  const [using, setUsing] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  // `showModal` rather than `open`: it is what traps focus, closes on Escape and
  // draws over the composer's own layers.
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])

  const found = sets
    ? searchStarters(query, only).map((one) => ({ starter: one.starter, from: one.set.title }))
    : TEMPLATES.map((starter) => ({ starter, from: null }))

  const use = (starter: Starter) => {
    setUsing(starter.id)
    setError(null)
    start(async () => setError(await onUse(starter)))
  }

  return (
    <dialog
      ref={dialog}
      aria-label={sets ? t.setsTitle : t.title}
      onClose={onClose}
      // A click on the dialog itself landed on the backdrop.
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current?.close()
      }}
      className={`m-auto rounded-2xl border border-accent/40 bg-surface p-0 text-ink backdrop:bg-black/70 ${
        sets ? 'w-[min(60rem,calc(100vw-1.5rem))]' : 'w-[min(32rem,calc(100vw-1.5rem))]'
      }`}
    >
      <div
        className={`flex flex-col gap-3 p-4 sm:p-5 ${sets ? 'h-[min(44rem,85dvh)]' : 'max-h-[85dvh]'}`}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-pixel text-lg uppercase leading-none">{sets ? t.setsTitle : t.title}</h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label={t.close}
            className="rounded-lg border border-line px-2.5 py-1 text-sm text-ink-muted transition hover:text-ink"
          >
            ✕
          </button>
        </div>

        {sets && (
          <>
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.search}
              aria-label={t.search}
              className="w-full rounded-lg border border-line bg-surface-raised px-3 py-2 text-sm outline-none focus:border-accent"
            />

            <div className="flex flex-wrap gap-1.5">
              <Chip on={only === null} onClick={() => setOnly(null)} label={t.all} />
              {STARTER_SETS.map((one) => (
                <Chip
                  key={one.id}
                  on={only === one.id}
                  onClick={() => setOnly(one.id)}
                  label={one.title}
                />
              ))}
            </div>
          </>
        )}

        <ErrorNote>{error}</ErrorNote>

        <ul
          className={`grid min-h-0 flex-1 content-start gap-2 overflow-y-auto overscroll-contain ${sets ? 'sm:grid-cols-2' : ''}`}
        >
          {found.map(({ from, starter }) => (
            <li
              key={starter.id}
              className="flex items-center gap-3 rounded-xl border border-line/60 p-2.5"
            >
              <Picture starter={starter} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{starter.name}</p>
                <p className="text-xs leading-relaxed text-ink-muted">{starter.hint}</p>
                {from && <p className="mt-1 text-[10px] text-ink-muted/70">{from}</p>}
              </div>
              <button
                type="button"
                disabled={pending}
                onClick={() => use(starter)}
                className="shrink-0 rounded-lg border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs transition hover:border-accent/70 disabled:opacity-50"
              >
                {pending && using === starter.id ? t.using : t.use}
                <CoinPrice coins={price} />
              </button>
            </li>
          ))}
          {found.length === 0 && <li className="text-sm text-ink-muted">{t.nothing}</li>}
        </ul>
      </div>
    </dialog>
  )
}

/**
 * The thing's picture, with what is bolted to it in the corner.
 *
 * Everywhere else a thing is drawn from its main piece alone, which makes the
 * chill lounge a picture of a lamp. So the piece there is most of goes first.
 */
function Picture({ starter }: { starter: Starter }) {
  const main = starter.spec.model
  const parts = (starter.spec.parts ?? []).map((part) => part.model)
  const most = parts.find((model, at) => parts.indexOf(model) !== at) ?? main
  const corner = [main, ...parts].find((model) => model !== most)

  return (
    <span className="relative size-16 shrink-0 rounded-lg bg-surface-raised">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumbnailFor(most)} alt="" loading="lazy" className="size-full object-contain" />
      {corner && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnailFor(corner)}
          alt=""
          loading="lazy"
          className="absolute -bottom-1 -right-1 size-7 rounded-md border border-line bg-surface object-contain"
        />
      )}
    </span>
  )
}

function Chip({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-full border px-2.5 py-1 text-xs transition ${
        on ? 'border-accent/60 bg-accent/15 text-ink' : 'border-line/60 text-ink-muted hover:text-ink'
      }`}
    >
      {label}
    </button>
  )
}
