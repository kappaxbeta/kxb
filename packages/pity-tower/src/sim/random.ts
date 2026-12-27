/**
 * Chance, kept inside the night it belongs to.
 *
 * The state of the dice is a number in the game, so two machines playing one
 * night roll the same numbers. For the same reason nothing in this folder calls
 * `Math.random`, `Math.sin`, `Math.pow` or `Math.hypot`: engines may disagree
 * about the last digit of those, and one digit is a different night by 3 AM.
 */
export type Dice = { rng: number }

export function roll(dice: Dice): number {
  dice.rng = (dice.rng + 0x6d2b79f5) >>> 0
  let t = dice.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const whole = (dice: Dice, low: number, high: number): number => low + Math.floor(roll(dice) * (high - low + 1))
export const pick = <T>(dice: Dice, from: readonly T[]): T => from[Math.min(from.length - 1, Math.floor(roll(dice) * from.length))]
export const far = (ax: number, ay: number, bx: number, by: number): number => Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by))

const CODES = 36 ** 5
export const freshSeed = (): number => Math.floor(Math.random() * CODES)
/** A seed as five letters somebody can read out, and back. */
export const codeOf = (seed: number): string => (seed % CODES).toString(36).toUpperCase().padStart(5, '0')
export function seedFromCode(code: string): number {
  const seed = Number.parseInt(code.replace(/[^0-9a-z]/gi, '').slice(0, 5), 36)
  return Number.isFinite(seed) ? seed : freshSeed()
}
