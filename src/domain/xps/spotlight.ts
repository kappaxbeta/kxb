import 'server-only'
import type { XpSummary } from '@/domain/xps/catalogue'

/**
 * The games that take turns playing themselves at the top of Browse.
 *
 * One list for both Browse pages - the public shop front at `/browse` and a
 * space's own at `/t/<slug>/browse` - so the band cannot show one set of games
 * to a stranger and another to a member. Only a game whose package ships a
 * preview can be here; the component that mounts them, and the map from id
 * to preview, is `src/app/arcade/spotlight.tsx`.
 *
 * Builtin file ids, like `FEATURED_XPS`. One switched off in the overlay
 * simply has no row and sits its turn out.
 */
export const SPOTLIGHT_XPS: readonly string[] = ['pity-racer', 'pity-shooter', 'pity-invasion', 'pity-king']

export interface SpotlightRow {
  id: string
  name: string
  blurb: string | null
  cover: string | null
  gamepad: boolean
}

/** The spotlight's games out of a catalogue already read, in the list's order. */
export function spotlightFrom(catalogue: readonly XpSummary[]): SpotlightRow[] {
  return SPOTLIGHT_XPS.flatMap((id) => {
    const xp = catalogue.find((row) => row.id === id)
    return xp ? [{ id: xp.id, name: xp.name, blurb: xp.blurb, cover: xp.cover, gamepad: xp.gamepad }] : []
  })
}
