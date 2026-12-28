import type { Said } from './german'

/**
 * The joke: the king feels sorry for you.
 *
 * Every fall on a tower makes the king a little more embarrassed about the
 * whole thing. His rings roll slower, come less often and stop taking the
 * ladders down after you; your jumps get a bit higher; by the third fall he
 * has quietly softened the girders so a drop of one storey no longer kills.
 * At the fifth he gives up on dignity altogether and floats the crown down to
 * wherever you are standing - tower cleared, falls counted, bonus forfeit.
 *
 * Like the other pity games: pity makes the round *end*, it never makes the
 * card look better. Every fall is on the scorecard.
 */

/** Falls on one tower at which the crown comes to you. */
export const GIMME_AT = 5

export type Mercy = {
  /** How fast a ring rolls, units a second. */
  ringSpeed: number
  /** Seconds between throws, before the jitter. */
  throwEvery: number
  /** The chance a ring takes a ladder down when it rolls over one. */
  ladderChance: number
  /** Multiplies the runner's jump. */
  jump: number
  /** How far the runner may fall and walk away. */
  fallLimit: number
}

/** Each tower is harder than the last, and each fall on it softer. */
export function mercy(tower: number, falls: number): Mercy {
  const pity = Math.min(falls, GIMME_AT - 1)
  return {
    ringSpeed: (2.5 + 0.35 * tower) * (1 - 0.12 * pity),
    throwEvery: (2.7 - 0.4 * tower) * (1 + 0.28 * pity),
    ladderChance: Math.max(0, (0.28 + 0.12 * tower) * (1 - 0.34 * pity)),
    jump: 1 + 0.05 * pity,
    fallLimit: pity >= 3 ? 4.2 : 2.1,
  }
}

const SORRY: readonly (Said | '')[] = [
  '',
  'the king noticed.',
  'the king feels sorry for you.',
  'the king softened the floors.',
  'the king is basically begging.',
]

export function sorryLine(falls: number): Said | '' {
  return SORRY[Math.min(falls, SORRY.length - 1)]
}

export const GIMME_LINE: Said = 'fine. the crown comes to you.'

/** What clearing a tower is called. */
export function clearName(falls: number, gimme: boolean): Said {
  if (gimme) return 'ABDICATED'
  if (falls === 0) return 'LONG LIVE YOU'
  if (falls <= 2) return 'CROWNED'
  return 'PITIED'
}

/** Points. */
export const POINTS = {
  over: 100,
  smash: 300,
  prism: 500,
  /** The bonus a tower starts with, and what it loses every BONUS_STEP seconds. */
  bonus: 5000,
  bonusTick: 100,
}

export const BONUS_STEP = 2
