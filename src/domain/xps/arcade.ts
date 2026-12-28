import type { XpSummary } from '@/domain/xps/catalogue'

/**
 * The Arcade: games one person can press play on, in this order.
 *
 * ---------------------------------------------------------------------------
 * Why a list, when `playable` already knows
 * ---------------------------------------------------------------------------
 * `playableByAnyone` answers "would this open for somebody alone", and the
 * things that would include a movie, a room written to prove stairs work, and
 * a market nobody wins. All true and none of them a game, and a document has no
 * field that says so. Which ones are is a judgement, so it is written down here
 * the way `FEATURED_XPS` is.
 *
 * The rule still has the last word: `arcadeFrom` drops anything that cannot be
 * played alone after all, so a game that grows a need for company leaves by
 * itself rather than keeping a button that leads nowhere. The other direction -
 * a new one-player game nobody added - is what `arcade.test.ts` is for.
 *
 * Builtin file ids. One an operator took off the shelf simply has no row.
 */
export const ARCADE_XPS: readonly string[] = [
  'kappa-jungle-run',
  'pity-huddle',
  'pity-dungeon',
  'pity-deck',
  'pity-fishing',
  'pity-tower',
  'pity-empire',
  'pity-racer',
  'pity-asteroid',
  'pity-shooter',
  'pity-invasion',
  'pity-king',
  'kappa-digital',
  'pity-pinball',
  'pity-golf',
  'pity-picker',
  'pity-bowling',
  'pity-bowling-2d',
  'pity',
  'floppy-bird',
  'peep-beat',
  'zibs-checkup',
  'ladder-run',
  'sidestep',
  'shooter',
]

export interface ArcadeGame {
  id: string
  name: string
  blurb: string | null
  cover: string | null
  gamepad: boolean
}

/** Whether this one is on the Arcade's wall, which is also where its page leads back to. */
export function inArcade(xp: Pick<XpSummary, 'id' | 'playable'>): boolean {
  return xp.playable && ARCADE_XPS.includes(xp.id)
}

/** The Arcade's games out of a catalogue already read, in the list's order. */
export function arcadeFrom(catalogue: readonly XpSummary[]): ArcadeGame[] {
  return ARCADE_XPS.flatMap((id) => {
    const xp = catalogue.find((row) => row.id === id)
    return xp && inArcade(xp) ? [{ id: xp.id, name: xp.name, blurb: xp.blurb, cover: xp.cover, gamepad: xp.gamepad }] : []
  })
}
