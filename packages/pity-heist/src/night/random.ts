/**
 * Chance, as a number that is handed on.
 *
 * Four browsers grow the same museum from the same code, so nothing in this
 * folder may call `Math.random`, nor `Math.sin` and its family: engines are
 * allowed to disagree about their last digit. `+ - * /` and `Math.sqrt` are
 * exact everywhere, and enough.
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

/** A night's code: five letters somebody can read out across a room. */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const MOST_SEED = LETTERS.length ** 5

export const freshSeed = (): number => Math.floor(Math.random() * MOST_SEED)
export function codeOf(seed: number): string {
  let left = ((Math.floor(seed) % MOST_SEED) + MOST_SEED) % MOST_SEED
  let code = ''
  for (let index = 0; index < 5; index += 1) {
    code = LETTERS[left % LETTERS.length] + code
    left = Math.floor(left / LETTERS.length)
  }
  return code
}
export function seedOf(code: string): number {
  let seed = 0
  for (const letter of code.toUpperCase().slice(0, 5)) seed = seed * LETTERS.length + Math.max(0, LETTERS.indexOf(letter))
  return seed
}
