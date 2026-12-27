'use client'

import { useSyncExternalStore } from 'react'

/**
 * A moment in the reader's own clock, not the server's.
 *
 * The page is rendered on a box in UTC; "until 14:00" from there is an hour
 * wrong for half of Europe. The server renders the ISO string, the browser
 * replaces it with its own reading - no effect, no flash of a wrong time
 * afterwards, because the server snapshot is the plain string.
 */
export function LocalTime({ iso, locale }: { iso: string; locale: string }) {
  const text = useSyncExternalStore(
    noop,
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso)),
    () => iso.replace('T', ' ').slice(0, 16) + ' UTC',
  )
  return <time dateTime={iso}>{text}</time>
}

function noop() {
  return () => undefined
}
