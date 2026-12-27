import Link from 'next/link'

/**
 * The way off the workbench.
 *
 * A copy of the latch in `src/app/components/game-latch.tsx`, as this folder's
 * rule asks, and a smaller one: that page is for players and opens a choice,
 * this one is for whoever is checking a level and goes straight back to Browse.
 * The class is shared, so the app hides both and a stick moves both.
 */
export function WayOut() {
  return (
    <Link
      href="/browse"
      aria-label="Back to the Thingiverse"
      className="rail-drawer-tab fixed top-[62%] left-0 z-[55] -translate-y-1/2 rounded-r-2xl border border-l-0 border-line bg-surface-raised/90 py-5 pr-2.5 pl-2 text-ink-muted shadow-lg backdrop-blur transition hover:border-accent hover:text-accent"
    >
      ←
    </Link>
  )
}
