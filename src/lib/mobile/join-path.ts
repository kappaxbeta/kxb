import { guestPathFromPastedLink, normaliseJoinCode } from '@/domain/guests/application'

/**
 * What the app scanned or was pasted, as a path on this site - or null.
 *
 * Three things reach the app's "join a battle" box: the QR on a match, which
 * is a guest link (`https://kxb.team/g/<token>`); that link pasted as text; and
 * the six-character code read aloud, typed in. Each becomes the page the web
 * itself would take it to:
 *
 * - a guest link on *this* site → `/g/<token>`, the guest door, which sends a
 *   member straight in as themselves and a signed-in stranger in as a guest
 *   under their own account (see `src/app/g/[token]/enter.ts`);
 * - the web's own `/join?c=…` address, or a bare code → `/join?c=<CODE>`,
 *   where the join form takes it from there.
 *
 * Confined, never followed: anything else - another site, another path, free
 * text - is null, for the reason `guestPathFromPastedLink` gives. A scanned code
 * is the easiest thing in the world to swap for one that points elsewhere, and
 * this must not become a way to open somebody else's page inside the app with
 * a kxb session sitting in it.
 */
export function joinPathFrom(input: string, origin: string): string | null {
  const text = input.trim()
  if (!text) return null

  const door = guestPathFromPastedLink(text, origin)
  if (door) return door

  let url: URL | null = null
  try {
    url = new URL(text)
  } catch {
    url = null
  }

  if (url) {
    let home: URL
    try {
      home = new URL(origin)
    } catch {
      return null
    }
    if (url.origin !== home.origin || url.pathname.replace(/\/$/, '') !== '/join') return null
    const code = normaliseJoinCode(url.searchParams.get('c') ?? '')
    return code ? `/join?c=${code}` : null
  }

  const code = normaliseJoinCode(text)
  return code ? `/join?c=${code}` : null
}
