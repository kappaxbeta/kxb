import { t } from './german'

/**
 * The joke: the rocks feel sorry for you.
 *
 * Every pity game has one rule that takes a failure and gives something back.
 * Here the failure is losing a ship, and each one buys the next life a little
 * mercy, cumulatively, for the rest of the game:
 *
 *   1. they noticed: the rocks slow down - and turn out to have faces.
 *   2. they feel sorry for you: a rock drifting at you steers round you.
 *   3. they are letting you win: a bubble round the ship takes one hit, and
 *      grows back with every new ship and every third wave.
 *
 * A warp gets kinder too: it looks at more places before it picks one. It
 * never gets kinder than three, and it wears thin: later waves are in more of
 * a hurry and have less patience for going round (`patience`). Without that a
 * player who never dodged could not lose - the demo pilot flew past wave forty
 * - and a game that cannot end is not being kind, it is being long. The score
 * never forgives anything.
 */

export const PITY_MAX = 3

export function pityLevel(deaths: number): number {
  return Math.max(0, Math.min(deaths, PITY_MAX))
}

/** Multiplies how fast rocks drift. */
export const rockPace = (pity: number) => 1 - 0.13 * pity

/** 1 on the first waves, running down to nothing by the ninth. */
const patience = (wave: number) => Math.max(0, Math.min(1, 1 - (wave - 2) / 7))

/** How hard a rock turns away from you, radians a second at point blank. */
export const swerve = (pity: number, wave: number) => (pity >= 2 ? 1.5 * patience(wave) : 0)

/** Multiplies the time between a saucer's shots. */
export const saucerPatience = (pity: number) => 1 + 0.35 * pity

/** How many landing spots a warp weighs up; one is pure luck. */
export const warpTries = (pity: number) => 1 + 2 * pity

/** The bubble, with a new ship; and whether this wave brings it back. */
export const hasShield = (pity: number) => pity >= 3
export const waveShield = (pity: number, wave: number) => hasShield(pity) && wave % 3 === 0

const SORRY = [
  '',
  'the rocks noticed. they slow down.',
  'the rocks feel sorry for you. they steer around.',
  'the rocks are letting you win. bubble up.',
]

export function sorryLine(pity: number): string {
  return t.any(SORRY[Math.min(Math.max(pity, 0), SORRY.length - 1)])
}

/** What the last card says about a final score. */
export function verdict(score: number, pity: number): string {
  if (score === 0) return t('the rocks would like to know if you are ok.')
  if (pity >= PITY_MAX && score < 3000) return t('they went around you and you still hit one. respect.')
  if (score < 1500) return t('space is very big. you found the rocks.')
  if (score < 6000) return t('slightly less gravel out there. thank you.')
  if (score < 20_000) return t('the belt is thinner. the rocks are impressed.')
  return t('the rocks would like to speak to your manager.')
}
