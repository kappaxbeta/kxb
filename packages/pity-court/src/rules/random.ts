/**
 * Chance, as a number that is handed on.
 *
 * It lives in the court, so whoever takes over running it goes on with the
 * same luck instead of dealing the evening again.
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

export function shuffled<T>(dice: Dice, from: readonly T[]): T[] {
  const list = [...from]
  for (let index = list.length - 1; index > 0; index -= 1) {
    const other = upTo(dice, index + 1)
    ;[list[index], list[other]] = [list[other], list[index]]
  }
  return list
}

export const freshSeed = (): number => Math.floor(Math.random() * 2 ** 31)
