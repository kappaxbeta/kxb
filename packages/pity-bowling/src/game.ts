import { t } from './german'
import { position, settled } from './score'

/**
 * The game around the lane: whose turn it is not (there is one of you), but
 * which ball, what it did, and whether the lane has started to feel sorry for
 * you.
 *
 * That last part is the name. Pity bowling is ordinary ten-pin with one
 * mercy: throw a ball that takes nothing - a gutter, a miss, a dribble that
 * stops halfway - and the bumpers come up for the next one. Just the next one.
 * It is the kids'-party rail, granted on demand and taken away again the moment
 * you have used it, and it is counted, because the scoresheet should know how
 * much help you had.
 *
 * Immutable on purpose: each change is a new object, so React can hold the
 * game as state and redraw the scoreboard when, and only when, a ball has
 * actually been decided.
 */

export type Phase = 'ready' | 'rolling' | 'sweep' | 'over'

export type Tone = 'strike' | 'spare' | 'pity' | 'count' | 'final'

export type Game = {
  rolls: readonly number[]
  phase: Phase
  /** Bumpers up for the next ball. */
  pity: boolean
  /** How many balls were thrown with the bumpers up. */
  pityTaken: number
  /** What the lane says about the last ball, and in what voice. */
  message: { text: string; tone: Tone } | null
}

export function newGame(): Game {
  return { rolls: [], phase: 'ready', pity: false, pityTaken: 0, message: null }
}

/**
 * What the lane says when you take nothing. In order, not at random: a run of
 * gutters reads as a conversation, and the same line twice in a row reads as
 * a machine.
 */
const CONSOLATIONS = [
  'aww. bumpers up.',
  'the lane felt that one. bumpers up.',
  'nobody saw. bumpers up.',
  'the pins are rooting for you. bumpers up.',
  'pity granted.',
  'we have all been there. bumpers up.',
  'honestly? brave. bumpers up.',
]

/**
 * A ball has been decided: record it and say something about it.
 *
 * `facing` is how many were standing in front of it, which is what tells a
 * strike from a spare from a count - and the lane knows that better than the
 * rolls do, so it is passed in rather than worked back out.
 */
export function scoreBall(game: Game, pins: number, facing: number): Game {
  const rolls = [...game.rolls, pins]
  const pityTaken = game.pityTaken + (game.pity ? 1 : 0)
  const after = position(rolls)

  let message: Game['message']
  if (pins === facing && facing === 10) message = { text: 'STRIKE', tone: 'strike' }
  else if (pins === facing) message = { text: 'SPARE', tone: 'spare' }
  else if (pins === 0) message = { text: t.any(CONSOLATIONS[pityTaken % CONSOLATIONS.length]), tone: 'pity' }
  else message = { text: pins === 1 ? t('1 pin') : t('{n} pins', { n: pins }), tone: 'count' }

  return {
    rolls,
    phase: 'sweep',
    // Granted for exactly one ball. A second gutter earns it again.
    pity: pins === 0 && !after.over,
    pityTaken,
    message,
  }
}

/** The sweep is done: next ball, or the end. */
export function nextBall(game: Game): Game {
  if (position(game.rolls).over) {
    const total = settled(game.rolls)
    const n = game.pityTaken
    const text = n === 0 ? t('{total} · no pity taken', { total }) : n === 1 ? t('{total} · 1 pity ball', { total }) : t('{total} · {n} pity balls', { total, n })
    return { ...game, phase: 'over', pity: false, message: { text, tone: 'final' } }
  }
  return { ...game, phase: 'ready' }
}

/** A ball that was thrown and taken back - dropped behind the foul line - is no ball at all. */
export function returned(game: Game): Game {
  return { ...game, phase: 'ready' }
}
