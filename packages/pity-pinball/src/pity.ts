import type { Said } from './german'

/**
 * The joke: the machine feels sorry for you.
 *
 * Every ball you lose to the drain (a saved ball does not count) makes the
 * table a little kinder for the rest of the game, in the order a pinball
 * operator would reach for if they could see your face:
 *
 *  1. a ball saver on every launch, and both outlane kickbacks loaded;
 *  2. a mercy post rises between the flippers, and the flippers grow;
 *  3. on what would have been your last drain: fine, one more ball.
 *
 * The score still counts every point honestly - pity buys you time on the
 * glass, never a bigger number - which is the same rule pity golf keeps.
 */

export type Mercy = {
  /** Seconds of ball saver after each launch. */
  save: number
  kickbacks: boolean
  post: boolean
  /** Flipper length multiplier. */
  flippers: number
}

const LEVELS: readonly Mercy[] = [
  { save: 0, kickbacks: false, post: false, flippers: 1 },
  { save: 9, kickbacks: true, post: false, flippers: 1 },
  { save: 12, kickbacks: true, post: true, flippers: 1.14 },
]

export function mercy(pity: number): Mercy {
  return LEVELS[Math.min(pity, LEVELS.length - 1)]
}

/** The pity level at which the machine hands over an extra ball, once a game. */
export const EXTRA_BALL_PITY = 3

const LINES: readonly (Said | '')[] = [
  '',
  'THE MACHINE NOTICED.',
  'THE MACHINE FEELS SORRY.',
  'FINE. ONE MORE BALL.',
]

export function pityLine(pity: number): Said | '' {
  return LINES[Math.min(pity, LINES.length - 1)]
}

/** What each kindness is called on the glass, for the HUD's little row of lamps. */
export const KINDNESSES = ['BALL SAVE', 'KICKBACKS', 'MERCY POST', 'BIG FLIPPERS', 'EXTRA BALL'] as const satisfies readonly Said[]

export function kindnessesLit(pity: number): boolean[] {
  return [pity >= 1, pity >= 1, pity >= 2, pity >= 2, pity >= EXTRA_BALL_PITY]
}

export const OUT_OF_MERCY: Said = 'THE MACHINE IS OUT OF MERCY.'
