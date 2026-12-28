import { t, type Said } from './german'

/**
 * The joke: the invaders feel sorry for you.
 *
 * Every pity game has one rule that takes a failure and gives something
 * back - the bumpers come up after a gutter ball, the cup grows after a miss.
 * Here the failure is losing a ship, and each one buys the next life a little
 * mercy, cumulatively, for the rest of the game:
 *
 *   1. they noticed: the march slows and the bombs come slower and rarer.
 *   2. they feel sorry for you: your cannon fires three at once.
 *   3. they are letting you win: a bubble round the cannon eats one bomb,
 *      and grows back with every wave and every new ship.
 *
 * It never gets kinder than three, and the score never forgives anything -
 * pity makes the game last, not the number bigger.
 */

export const PITY_MAX = 3

export function pityLevel(deaths: number): number {
  return Math.max(0, Math.min(deaths, PITY_MAX))
}

/** Multiplies the time between march steps: bigger is slower. */
export const marchSlowdown = (pity: number) => 1 + 0.22 * pity

/** Multiplies how fast a bomb falls. */
export const bombSpeedFactor = (pity: number) => 1 - 0.12 * pity

/** Multiplies the time between bombs. */
export const bombDelayFactor = (pity: number) => 1 + 0.35 * pity

/** Three shots at once. */
export const hasSpread = (pity: number) => pity >= 2

/** The bubble. */
export const hasShield = (pity: number) => pity >= 3

const SORRY: readonly (Said | '')[] = [
  '',
  'the invaders noticed.',
  'the invaders feel sorry for you. triple shot.',
  'the invaders are letting you win. bubble up.',
]

export function sorryLine(pity: number): string {
  return t.any(SORRY[Math.min(Math.max(pity, 0), SORRY.length - 1)])
}

/** What the last card says about a final score. */
export function verdict(score: number, pity: number): string {
  if (score === 0) return t('they did not even have to try.')
  if (pity >= PITY_MAX && score < 1500) return t('they let you win and you still lost. respect.')
  if (score < 800) return t('the invasion was a success. for them.')
  if (score < 2500) return t('you slowed them down. slightly.')
  if (score < 6000) return t('the planet is grateful. mostly.')
  return t('the invaders would like to file a complaint.')
}
