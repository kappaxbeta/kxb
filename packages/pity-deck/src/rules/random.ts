/**
 * A small seeded generator (mulberry32) whose whole state is one number.
 *
 * The number lives in the run, so a saved run remembers which card was coming
 * next and a reload cannot be used to shuffle again. Sparks and stars use
 * `Math.random`, because nothing should ever depend on them.
 */
export interface Dice {
  dice: number
}

export function roll(at: Dice): number {
  at.dice = (at.dice + 0x6d2b79f5) >>> 0
  let t = at.dice
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function shuffled<T>(at: Dice, list: readonly T[]): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(roll(at) * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** `n` different ones, or all of them if there are fewer. */
export const some = <T>(at: Dice, list: readonly T[], n: number): T[] => shuffled(at, list).slice(0, n)

export const freshSeed = () => Math.floor(Math.random() * 2 ** 31)
