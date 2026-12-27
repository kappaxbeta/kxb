import type { Card } from '../cards'
import type { Rival } from '../rivals'

/**
 * A run, as one plain JSON value. Saving it is `JSON.stringify`, and what is
 * loaded plays on exactly as the original would have.
 */

export const DIGNITY = 5
export const HEALTH = 45
export const NERVE = 3
export const HAND = 5
/** More than this and a draw is wasted. */
export const HAND_MAX = 9
/** Damage taken before the crowd throws something. */
export const CROWD_FULL = 12
/** From this turn on a rival gets a little angrier every turn, so no fight goes on for ever. */
export const LATE = 12

export interface You {
  hp: number
  max: number
  guard: number
  hype: number
  static: number
  nerve: number
  /** All the damage this fight has done to you. */
  taken: number
  /** Damage since the crowd last threw something. */
  pity: number
}

export interface Them {
  hp: number
  max: number
  guard: number
  hype: number
  guilt: number
  static: number
  /** Which of its turns is next. */
  step: number
}

export interface Fight {
  turn: number
  you: You
  them: Them
  draw: Card[]
  hand: Card[]
  used: Card[]
  /**
   * Played this turn, and on the table until it ends. Not in `used`, or two
   * free cards that draw could shuffle each other back for ever.
   */
  played: Card[]
}

/** Where a run is: what it is waiting for you to do. */
export type Stage =
  | { at: 'fight' }
  /** You won. Take an ordinary card, or throw one of yours away. */
  | { at: 'won'; offer: string[] }
  /** You lost. Take a better one. */
  | { at: 'lost'; offer: string[]; sorry: Sorry }
  /** Out of dignity: keep one card for the next run. */
  | { at: 'over'; offer: string[]; kept: string | null }
  | { at: 'champion' }

/** How sorry a rival is: 0 barely, 1 very, 2 utterly. */
export type Sorry = 0 | 1 | 2

export interface Run {
  v: 1
  seed: number
  dice: number
  /** The next card's number. */
  next: number
  deck: Card[]
  /** Which of the nine rivals you are at, from 0. */
  rung: number
  /** What the rival at this rung still has, after any earlier try at it. */
  left: number
  /** Tries at this rung so far. */
  tries: number
  dignity: number
  losses: number
  stage: Stage
  fight: Fight
  /** Somebody who is not one of the nine, for a fight that is not part of a run. */
  foe?: Rival
}

export type Command =
  | { do: 'play'; uid: number }
  | { do: 'end' }
  /** Lose, on purpose, now. */
  | { do: 'lie-down' }
  | { do: 'take'; id: string }
  /** After a win: throw a card out of the deck instead of taking one. */
  | { do: 'tidy'; uid: number }
  | { do: 'skip' }

/**
 * A copy that shares only what never changes (the cards themselves). By hand
 * rather than `structuredClone`, because a bot weighing up a turn makes
 * hundreds of these.
 */
export function copy(run: Run): Run {
  const { fight } = run
  return {
    ...run,
    deck: [...run.deck],
    stage: { ...run.stage },
    fight: {
      turn: fight.turn,
      you: { ...fight.you },
      them: { ...fight.them },
      draw: [...fight.draw],
      hand: [...fight.hand],
      used: [...fight.used],
      played: [...fight.played],
    },
  }
}
