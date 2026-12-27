'use client'

import Link, { useLinkStatus } from 'next/link'

/**
 * The store's next page, as a link rather than a fetch.
 *
 * ---------------------------------------------------------------------------
 * Why the URL carries it
 * ---------------------------------------------------------------------------
 * The rows are drawn from a server read - the store is every level this space
 * may play, resolved against the version rule in `listPlayableXps` - so the
 * next page has to come from the server either way. A server action would be
 * the other route, and on this page it is the worse one: `requireTenant`
 * writes cookies, which re-renders the whole page behind the action anyway.
 *
 * A soft navigation to the same route with `?more=` raised re-runs the page
 * with a bigger limit and keeps every client component where it is - the open
 * tab is `useState` in `BrowseTabs`, so pressing this does not throw somebody
 * back to the first tab. `scroll={false}` keeps them at the bottom of the list
 * they were reading, where the new rows arrive.
 *
 * `prefetch={false}` because a prefetch here is the whole page's queries, run
 * for a button most visits never press.
 */
export function LoadMore({ href, label }: { href: string; label: string }) {
  return (
    <div className="mt-6 flex justify-center">
      <Link
        href={href}
        scroll={false}
        prefetch={false}
        className="rounded-full border border-accent/60 px-4 py-1.5 text-xs text-accent transition hover:bg-accent/10"
      >
        <Label label={label} />
      </Link>
    </div>
  )
}

/**
 * The words, dimmed while the next page is on its way.
 *
 * Opacity rather than different words, so the pill does not change width under
 * the pointer - see the note on `useLinkStatus` about layout shift.
 */
function Label({ label }: { label: string }) {
  const { pending } = useLinkStatus()
  return <span className={pending ? 'animate-pulse opacity-60' : undefined}>{label}</span>
}
