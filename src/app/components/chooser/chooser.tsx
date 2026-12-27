'use client'

import { type ReactNode, useState } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'

/** One thing on offer. */
export interface Choice {
  id: string
  label: string
  shelf: string
  /** A still, or null to draw `mark` instead. */
  picture: string | null
  /** Drawn where there is no picture. Falls back to the first letter. */
  mark?: ReactNode
  /** A few words under the name. */
  detail?: string
}

/**
 * Choosing something by looking at it.
 *
 * Browse on the left, see the one you pressed on the right, and only then take
 * it. The second press is the point: a world, a body or a lamp is chosen by
 * what it looks like, and a still the size of a stamp does not settle it - so
 * looking has to be free, and cannot be the same click as deciding.
 *
 * This is the machinery. What is on offer and what a preview *is* belong to
 * `world-chooser`, `body-chooser` and `prop-chooser`, which are a list and a
 * subject each.
 */
export function Chooser({
  title,
  choices,
  shelves,
  current,
  fit = 'contain',
  preview,
  blocked = false,
  onSearch,
  onLook,
  onPick,
  onClose,
}: {
  title: string
  choices: readonly Choice[]
  shelves: readonly { id: string; label: string }[]
  current: string | null
  /** A cut-out sits inside its tile; a photograph of a place fills it. */
  fit?: 'contain' | 'cover'
  preview: (id: string) => ReactNode
  /** The thing being looked at turned out not to be usable. */
  blocked?: boolean
  /** Told what is being searched for, when the list is not everything. */
  onSearch?: (term: string) => void
  onLook?: (id: string) => void
  onPick: (id: string) => void
  onClose: () => void
}) {
  const stocked = shelves.filter((one) => choices.some((choice) => choice.shelf === one.id))
  const [looking, setLooking] = useState(current ?? choices[0]?.id ?? null)
  const [shelf, setShelf] = useState(
    choices.find((choice) => choice.id === current)?.shelf ?? stocked[0]?.id ?? null,
  )
  const [term, setTerm] = useState('')

  const needle = term.trim().toLowerCase()
  // A search looks on every shelf: somebody typing a name has already given up
  // on knowing where it is kept.
  const found = choices.filter((choice) =>
    needle ? choice.label.toLowerCase().includes(needle) : choice.shelf === shelf,
  )
  const shown = found.slice(0, MOST)
  const chosen = choices.find((choice) => choice.id === looking)

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex h-[min(44rem,calc(100dvh-2rem))] flex-col gap-3 p-4 sm:max-w-5xl">
        <DialogTitle className="pr-10 text-base">{title}</DialogTitle>

        <div className="flex min-h-0 flex-1 flex-col-reverse gap-4 md:flex-row">
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            <input
              value={term}
              onChange={(event) => {
                setTerm(event.target.value)
                onSearch?.(event.target.value)
              }}
              placeholder="Search by name"
              aria-label="Search by name"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground/30"
            />

            {stocked.length > 1 && !needle ? (
              <div className="flex max-h-20 shrink-0 flex-wrap gap-1.5 overflow-y-auto">
                {stocked.map((one) => (
                  <button
                    key={one.id}
                    type="button"
                    aria-pressed={shelf === one.id}
                    onClick={() => setShelf(one.id)}
                    className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                      shelf === one.id
                        ? 'border-foreground bg-foreground text-background'
                        : 'border-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {one.label}
                  </button>
                ))}
              </div>
            ) : null}

            <ul className="grid min-h-0 flex-1 auto-rows-max grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2 overflow-y-auto p-0.5">
              {shown.map((choice) => (
                <li key={choice.id}>
                  <button
                    type="button"
                    aria-pressed={choice.id === looking}
                    title={choice.label}
                    onClick={() => {
                      setLooking(choice.id)
                      onLook?.(choice.id)
                    }}
                    onDoubleClick={() => onPick(choice.id)}
                    className={`w-full overflow-hidden rounded-xl border text-left transition-colors ${
                      choice.id === looking
                        ? 'border-foreground ring-1 ring-foreground'
                        : 'border-border hover:border-foreground/40'
                    }`}
                  >
                    <Picture choice={choice} fit={fit} />
                    <span className="block truncate px-2 pt-1.5 text-xs">{choice.label}</span>
                    <span className="block h-5 truncate px-2 text-[11px] text-muted-foreground">
                      {choice.detail}
                    </span>
                  </button>
                </li>
              ))}
              {shown.length === 0 ? (
                <li className="col-span-full py-8 text-center text-sm text-muted-foreground">
                  Nothing by that name.
                </li>
              ) : null}
              {found.length > shown.length ? (
                <li className="col-span-full py-3 text-center text-xs text-muted-foreground">
                  {found.length - shown.length} more. Keep typing to narrow it down.
                </li>
              ) : null}
            </ul>
          </div>

          <div className="flex shrink-0 flex-col gap-3 md:w-[26rem]">
            <div className="relative h-44 overflow-hidden rounded-xl border border-border bg-muted md:h-auto md:min-h-0 md:flex-1">
              {looking ? preview(looking) : null}
            </div>
            <button
              type="button"
              disabled={!chosen || blocked}
              onClick={() => chosen && onPick(chosen.id)}
              className="shrink-0 truncate rounded-full bg-foreground px-4 py-2 text-sm text-background disabled:opacity-40"
            >
              {chosen ? `Use ${chosen.label}` : 'Pick one to look at'}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** Past this a search has not narrowed anything yet, and the tiles are only weight. */
const MOST = 200

function Picture({ choice, fit }: { choice: Choice; fit: 'contain' | 'cover' }) {
  return (
    <span className="grid aspect-[4/3] w-full place-items-center bg-muted text-muted-foreground">
      {choice.picture ? (
        // eslint-disable-next-line @next/next/no-img-element -- a thumbnail already at the size it is drawn, or a data URL
        <img
          src={choice.picture}
          alt=""
          loading="lazy"
          className={`h-full w-full ${fit === 'cover' ? 'object-cover' : 'object-contain p-1.5'}`}
          // A model nobody has photographed yet is an empty tile with a name,
          // not a broken-image glyph.
          onError={(event) => {
            event.currentTarget.style.visibility = 'hidden'
          }}
        />
      ) : (
        (choice.mark ?? <span className="text-2xl">{choice.label.slice(0, 1).toUpperCase()}</span>)
      )}
    </span>
  )
}
