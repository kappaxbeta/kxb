'use client'

import { useEffect, useRef } from 'react'
import { hueFor } from '@/app/components/hue'
import '@/app/components/cartridge/sheet.css'

/**
 * What a cartridge says when you pick it up.
 *
 * ---------------------------------------------------------------------------
 * Why clicking opens this rather than doing the thing
 * ---------------------------------------------------------------------------
 * A cartridge has one face and about eight words on it. That is the right
 * amount to *choose* by and nowhere near enough to decide by - the blurb, the
 * level's rules, where it came from and whether this space has it already are
 * all real questions somebody asks before they commit. The card grid answered
 * them by printing everything on every card, which is why a row of them was
 * four hundred pixels tall and still cut the blurb at four lines.
 *
 * So the shelf shows the thing and this shows the facts, and the verbs live
 * here where there is room to say what each one does.
 *
 * ---------------------------------------------------------------------------
 * A panel under the shelf, not a modal over the page
 * ---------------------------------------------------------------------------
 * Two of the three surfaces that use this are already inside something: the
 * battle wizard is a `role="dialog"` with its own Escape handler, and the
 * space's browse tabs sit in a page with a rail down the side. A second
 * full-screen layer inside the first is a dialog inside a dialog - two things
 * listening for Escape on `window`, where the one that closes is whichever
 * registered first, which is not a thing anybody can reason about.
 *
 * Inline has no such argument with its host. It also matches what the list
 * version of this picker always did - open the row you tapped, in place - so
 * nobody has to learn a new gesture to get the same answer.
 *
 * The actions arrive as `children`. This file knows nothing about magazines,
 * places or matches, and should not learn.
 *
 * ---------------------------------------------------------------------------
 * Lit by the cartridge it came out of
 * ---------------------------------------------------------------------------
 * The shelf draws it in the gap under the row (see `shelf.tsx`), with a notch
 * pointing up at the column, so "which one is this about" is answered by
 * geometry rather than by reading the title. The panel then takes the shell's
 * hue for its edge and its wash, and the level's own picture, blurred to
 * colour, as the light behind the words: the same cover that is on the
 * cartridge, so the panel looks like it was poured out of it.
 *
 * Close is a corner button rather than a word at the end of the verbs. It was
 * the last thing in a row of actions, the same size as them, which made
 * "never mind" read like one of the choices.
 */

export function CartridgeSheet({
  reference,
  hue,
  name,
  blurb,
  cover,
  facts,
  badge,
  note,
  closeLabel,
  noPicture,
  onClose,
  children,
}: {
  /** Only for the hue, so the panel is lit in the colour of the shell it opened from. */
  reference: string
  /** The level's own colour, when it named one. Otherwise derived from `reference`. */
  hue?: number
  name: string
  blurb: string | null
  cover: string | null
  /** One line of the level's own rules. Monospaced, as everywhere else. */
  facts: string | null
  /** Where it came from, or where it already is. A word, over the picture. */
  badge?: string | null
  /** A refusal or a warning that belongs above the buttons rather than on one. */
  note?: React.ReactNode
  closeLabel: string
  /** What the picture area says when the level has never been photographed. */
  noPicture: string
  onClose: () => void
  children: React.ReactNode
}) {
  const panel = useRef<HTMLDivElement>(null)

  /*
    Brought into view when it opens.

    The shelf can be several rows tall inside a container that scrolls, so the
    cartridge somebody clicked is often near the bottom of what they can see and
    the panel under it is entirely below the fold. `'nearest'` rather than
    `'center'`: if it is already visible, nothing should move at all.
  */
  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [reference])

  return (
    <div
      ref={panel}
      role="group"
      aria-label={name}
      className="cartridge-sheet"
      style={{ '--box-hue': hue ?? hueFor(reference) } as React.CSSProperties}
    >
      <div className="cartridge-sheet-panel">
        {/* The cover again, blurred to a colour field. Decoration only - the
            real picture is the one beside the words. */}
        {cover && (
          /* eslint-disable-next-line @next/next/no-img-element -- the same cover as below, already in the cache */
          <img src={cover} alt="" aria-hidden className="cartridge-sheet-ambient" />
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          title={closeLabel}
          className="cartridge-sheet-close"
        >
          <svg viewBox="0 0 16 16" aria-hidden className="size-3.5">
            <path d="M3.5 3.5l9 9m0-9l-9 9" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          </svg>
        </button>

        <div className="relative flex flex-col gap-5 p-4 sm:flex-row sm:gap-6 sm:p-5">
          {/* A fixed width, so a long blurb and a short one produce the same
              shape - but the cover's own height. They are not all one aspect,
              and a 16:10 crop cut the title off the wider ones. */}
          <div className="cartridge-sheet-picture">
            {cover ? (
              /* eslint-disable-next-line @next/next/no-img-element -- the same
                 PNG the shelf just drew onto the cartridge, out of the browser
                 cache. The optimiser has nothing to add here but a hop. */
              <img
                src={cover}
                alt={`${name}, drawn from inside the level`}
                className="block h-auto w-full"
              />
            ) : (
              /* An empty lit room rather than the words "no picture yet" - the
                 shared way to say "this is a place" (DESIGN.md), and the one
                 thing that cannot be mistaken for a real cover. */
              <div className="relative isolate aspect-[16/10] w-full">
                <span aria-hidden className="neon-horizon" />
                <span aria-hidden className="neon-floor" />
                <span className="sr-only">{noPicture}</span>
              </div>
            )}

            {/* Top left, because the close button owns the top right of the
                panel and on a phone the picture is directly under it. */}
            {badge && <span className="cartridge-sheet-badge">{badge}</span>}
          </div>

          <div className="min-w-0 flex-1 sm:pr-8">
            {facts && <p className="cartridge-sheet-facts">{facts}</p>}

            <h3 className="cartridge-sheet-title">{name}</h3>

            {/* Not clamped, unlike the card. Reading the whole blurb is what this
                panel is for; one that cut it would leave nowhere that does not. */}
            {blurb && (
              <p className="mt-3 max-w-[68ch] text-sm leading-[1.65] text-ink/80">{blurb}</p>
            )}

            {note && <div className="mt-3">{note}</div>}

            <div className="cartridge-sheet-verbs">{children}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
