'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

/**
 * The way out of a game that has the whole window.
 *
 * Inside a space every page has the rail, and on a phone the rail has a latch
 * on the left edge. A game with an address of its own had neither: signed in,
 * on a phone, full screen, there was no way back to anything. So this is the
 * same latch on the same edge, and behind it the few places somebody wants
 * from here rather than a space's whole navigation.
 *
 * It opens rather than leaves, because it sits near a thumb that is busy: a
 * brush against it should cost a glance and not the match.
 *
 * `rail-drawer-tab` is the space's own class and is worn on purpose. The app
 * draws its own menu over these pages and hides that class (`[data-app]` in
 * globals.css), so there it is gone with nothing extra said - and a game with
 * a stick on that side moves both latches up out of its way with one rule.
 */

export interface LatchWords {
  open: string
  /** Back to the space you were in last. */
  space: string
  browse: string
  signIn: string
  stay: string
}

export function GameLatch({ home, t }: { home: string | null; t: LatchWords }) {
  const [open, setOpen] = useState(false)
  const first = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    if (!open) return
    first.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const row =
    'flex min-h-12 items-center rounded-xl border border-line bg-surface/70 px-4 text-base text-ink transition hover:border-accent hover:text-accent'
  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          data-pad-last
          aria-label={t.open}
          aria-expanded={false}
          className="rail-drawer-tab fixed top-[62%] left-0 z-[55] -translate-y-1/2 rounded-r-2xl border border-l-0 border-line bg-surface-raised/90 py-5 pr-2.5 pl-1.5 text-ink-muted shadow-lg backdrop-blur transition hover:border-accent hover:text-accent active:bg-surface"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 3.5h12a.5.5 0 0 1 .5.5v10a.5.5 0 0 1-.5.5H3" />
            <path d="M6.5 3.5v11" />
            <path d="m2.6 7.4 2 1.6-2 1.6" />
          </svg>
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-[60]">
          <button
            type="button"
            tabIndex={-1}
            aria-label={t.stay}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <nav
            aria-label={t.open}
            className="absolute inset-y-0 left-0 flex w-[min(19rem,84vw)] flex-col justify-center gap-2.5 border-r border-line bg-surface-raised p-5"
          >
            <Link ref={first} href={home ?? '/login'} className={row}>
              {home ? t.space : t.signIn}
            </Link>
            <Link href="/arcade" className={row}>
              {t.browse}
            </Link>
            <button type="button" onClick={() => setOpen(false)} className={row}>
              {t.stay}
            </button>
          </nav>
        </div>
      )}
    </>
  )
}
