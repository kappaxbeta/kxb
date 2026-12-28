import { t } from './german'

/**
 * The joke: the fish feel sorry for you.
 *
 * Every pity game has one rule that takes a failure and gives something back.
 * Here the failure is a fish that got away - or a night with an empty bucket -
 * and the ones still in the water talk about it:
 *
 *   1. they noticed: they pull softer, and turn out to have faces.
 *   2. they feel sorry for you: they swim over from much further to bite.
 *   3. they are letting you win: now and then one jumps into the bucket.
 *
 * It never gets kinder than three, and it wears thin: by the tenth night they
 * have a sea to run (`patience`). Without that a player who only ever snapped
 * lines could not lose. The score never forgives anything.
 */
export const PITY_MAX = 3

/** What each way of losing a fish is worth: one that slips off is only half a tragedy. */
export const SNAP_SORROW = 1
export const SLIP_SORROW = 0.5

export const pityLevel = (sorrow: number) => Math.max(0, Math.min(Math.floor(sorrow), PITY_MAX))

/** 1 on the first nights, running down to nothing by the tenth. */
const patience = (night: number) => Math.max(0, Math.min(1, 1 - (night - 2) / 8))

/** Multiplies how hard a fish pulls. */
export const softness = (pity: number, night: number) => 1 - 0.12 * pity * patience(night)

/** Multiplies how far off a fish notices the hook. */
export const interest = (pity: number, night: number) => (pity >= 2 ? 1 + 1.1 * patience(night) : 1)

/** From the second step a fish will turn round for you. */
export const turnsRound = (pity: number, night: number) => pity >= 2 && patience(night) > 0

/** Seconds until the next one jumps, or null when nobody is that sorry. */
export const jumpWait = (pity: number, night: number, roll: number) =>
  pity >= PITY_MAX && patience(night) > 0 ? (12 + 8 * roll) / Math.max(0.25, patience(night)) : null

const SORRY = [
  '',
  'the fish noticed. they pull softer.',
  'the fish feel sorry for you. they come to the hook.',
  'the fish are letting you win. mind the bucket.',
]

export function sorryLine(pity: number): string {
  return t.any(SORRY[Math.min(Math.max(pity, 0), SORRY.length - 1)])
}

/** What the last card says about a final score. */
export function verdict(score: number, pity: number): string {
  if (score === 0) return t('the fish would like to know if you are ok.')
  if (pity >= PITY_MAX && score < 1500) return t('they jumped into the bucket and it still was not enough.')
  if (score < 800) return t('the sea is very big. you got it wet.')
  if (score < 3000) return t('a nice evening out. the fish thought so too.')
  if (score < 9000) return t('the bucket is heavy. the fish are impressed.')
  return t('the sea would like some of those back.')
}
