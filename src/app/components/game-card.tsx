import Link from 'next/link'

/**
 * One game, as a card: its picture, its name, and what you can do with it.
 *
 * ---------------------------------------------------------------------------
 * One card for the Arcade, the store and the magazine
 * ---------------------------------------------------------------------------
 * The store and the magazine used to be shelves of 3D cartridges on a canvas.
 * On a phone that was two small cassettes a row with the cover smaller still,
 * and the picture could part company with the presses: a browser that will not
 * give a canvas the size it asks for draws the shelf somewhere other than where
 * it is pressed, and the cartridge above the one you touched opened. A card is
 * its own element, so the thing you press is the thing you see.
 *
 * What a press *does* is the caller's. A public page has an address to go to
 * (`href`); a space's own shelf opens the card where it stands (`onPress`).
 */

/** The one loud button on a card. */
export const CARD_LEAD =
  'inline-flex min-h-11 items-center rounded-full bg-accent px-6 text-sm font-medium text-canvas transition hover:opacity-90 disabled:opacity-50'

/** The quiet one beside it. */
export const CARD_ASIDE =
  'inline-flex min-h-11 items-center text-sm text-ink-muted transition hover:text-ink'

/** The grid they stand in: one across on a small phone, three on a desk. */
export const CARD_GRID = 'grid grid-cols-1 gap-4 min-[26rem]:grid-cols-2 lg:grid-cols-3'

export function GameCard({
  name,
  cover,
  blurb,
  press,
  sticker,
  facts,
  open = false,
  dimmed = false,
  more,
  children,
}: {
  name: string
  cover: string | null
  blurb: string | null
  /** What the picture does: go somewhere, or call back. */
  press: { href: string } | { onPress: () => void }
  /** Beside the name. */
  sticker?: React.ReactNode
  /** One line under the name: where it came from, and its own rules. */
  facts?: string | null
  /** Unfolded: the whole blurb, and `more` under the buttons. */
  open?: boolean
  /** Held back, still openable. For a shelf entry whose level is gone. */
  dimmed?: boolean
  more?: React.ReactNode
  /** The buttons. */
  children: React.ReactNode
}) {
  const frame = 'relative isolate block aspect-video w-full overflow-hidden bg-[oklch(0.06_0.02_265)]'
  const picture = cover ? (
    // eslint-disable-next-line @next/next/no-img-element -- our own shot or a guarded route into the project's files; the optimiser adds only a hop
    <img
      src={cover}
      alt=""
      loading="lazy"
      className="size-full object-cover transition duration-500 group-hover:scale-[1.03]"
    />
  ) : (
    <>
      <span className="neon-horizon" />
      <span className="neon-floor" />
    </>
  )

  return (
    <li
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-surface/40 transition hover:border-accent/70 ${
        open ? 'border-accent/70' : 'border-line/60'
      } ${dimmed ? 'opacity-70' : ''}`}
    >
      {/* Out of the tab order and hidden from a reader: a button below does the same thing, with a name. */}
      {'href' in press ? (
        <Link href={press.href} tabIndex={-1} aria-hidden className={frame}>
          {picture}
        </Link>
      ) : (
        <button type="button" onClick={press.onPress} tabIndex={-1} aria-hidden className={frame}>
          {picture}
        </button>
      )}

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 break-words font-pixel text-lg uppercase leading-tight">{name}</h3>
          {sticker}
        </div>
        {facts && <p className="mt-1.5 font-mono text-[11px] text-ink-muted">{facts}</p>}
        {blurb && (
          <p className={`mt-2 text-sm leading-relaxed text-ink-muted ${open ? '' : 'line-clamp-2'}`}>
            {blurb}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-4">{children}</div>
        {open && more && <div className="mt-4 space-y-3 border-t border-line/40 pt-4">{more}</div>}
      </div>
    </li>
  )
}
