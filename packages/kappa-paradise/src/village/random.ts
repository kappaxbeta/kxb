/**
 * Chance, as a number that is handed on.
 *
 * A village is grown from its number and must grow the same way on every
 * visit, so nothing in this folder calls `Math.random`: the land would move
 * under a saved garden.
 */
export type Dice = { rng: number }

export function roll(dice: Dice): number {
  dice.rng = (dice.rng + 0x6d2b79f5) >>> 0
  let t = dice.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const upTo = (dice: Dice, many: number): number => Math.min(many - 1, Math.floor(roll(dice) * many))
export const pick = <T>(dice: Dice, from: readonly T[]): T => from[upTo(dice, from.length)]

export const MOST_SEED = 2 ** 31
/** The one place luck comes from outside: which village somebody gets. */
export const freshSeed = (): number => Math.floor(Math.random() * MOST_SEED)
