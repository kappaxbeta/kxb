import { boost, MAX_SHIELD } from './boosters'
import type { Fighter } from './fighter'
import { ARSENAL } from './weapons'

/**
 * Feeling sorry for you.
 *
 * Counted in deaths since you last got anybody. One is nothing, everybody dies
 * once. After that the island starts slipping you things on your way back in -
 * a shield, then speed, then a real gun, and finally everything at once, with
 * the whole lobby told about it. One kill and it is over; pity is not a prize.
 *
 * Bots feel it too, in the other sense: their aim goes soft on somebody at
 * `SOFT` or past it (../bots/brain).
 */

export const SOFT = 3
export const FULL_PITY = 5

type Gift = { shield: number; haste: boolean; overdrive: boolean; rail: boolean; words: string }

const GIFTS: readonly (Gift | null)[] = [
  null,
  null,
  { shield: 25, haste: false, overdrive: false, rail: false, words: 'here. half a shield.' },
  { shield: 50, haste: true, overdrive: false, rail: false, words: 'the island noticed. run.' },
  { shield: 50, haste: true, overdrive: false, rail: true, words: 'somebody left you a rail.' },
  { shield: 100, haste: true, overdrive: true, rail: true, words: 'EVERYBODY FEELS SORRY' },
]

export const giftFor = (pity: number): Gift | null => GIFTS[Math.min(pity, FULL_PITY)] ?? null

/** Hands somebody whatever they have coming as they arrive. Says what to tell them, if anything. */
export function comfort(fighter: Fighter, now: number): string | null {
  const gift = giftFor(fighter.pity)
  if (!gift) return null
  fighter.shield = Math.min(MAX_SHIELD, Math.max(fighter.shield, gift.shield))
  if (gift.haste) boost(fighter, 'haste', now)
  if (gift.overdrive) boost(fighter, 'overdrive', now)
  if (gift.rail) {
    fighter.special = 'rail'
    fighter.ammo = ARSENAL.rail.ammo
    fighter.holding = 'rail'
  }
  return gift.words
}
