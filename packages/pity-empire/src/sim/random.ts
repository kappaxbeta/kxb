/**
 * Chance, kept inside the game it belongs to.
 *
 * The state of the dice is a number in the save. Two machines playing one file
 * roll the same numbers, and a war loaded tomorrow goes on as it would have
 * today. So nothing in this folder may call `Math.random`, and nothing may call
 * `Math.sin` or `Math.pow` either: engines are allowed to disagree about their
 * last digit, and one digit is a different war ten minutes later.
 */
export type Dice = { rng: number }

export function roll(dice: Dice): number {
  dice.rng = (dice.rng + 0x6d2b79f5) >>> 0
  let t = dice.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const between = (dice: Dice, low: number, high: number): number => low + roll(dice) * (high - low)
export const whole = (dice: Dice, low: number, high: number): number => Math.floor(between(dice, low, high + 1))
export const pick = <T>(dice: Dice, from: readonly T[]): T => from[Math.min(from.length - 1, Math.floor(roll(dice) * from.length))]

/** A direction, from a part of a turn (0 to 1), in plain arithmetic: a parabola bent into a sine. */
export function heading(turn: number): [number, number] {
  return [wave(turn + 0.25), wave(turn)]
}
function wave(turn: number): number {
  const t = (turn - Math.floor(turn)) * 2
  const half = t < 1 ? t : t - 1
  const flat = 4 * half * (1 - half)
  const round = flat * (0.775 + 0.225 * flat)
  return t < 1 ? round : -round
}

export const length = (x: number, y: number): number => Math.sqrt(x * x + y * y)
export const freshSeed = (): number => Math.floor(Math.random() * 36 ** 5)
