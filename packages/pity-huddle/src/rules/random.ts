/**
 * A small seeded generator (mulberry32) whose whole state is one number, kept
 * in the run: a saved run remembers what was coming, so a reload is not a way
 * to roll again.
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

export const pick = <T>(at: Dice, list: readonly T[]): T => list[Math.floor(roll(at) * list.length)]

export function shuffled<T>(at: Dice, list: readonly T[]): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(roll(at) * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export const freshSeed = () => Math.floor(Math.random() * 2 ** 31)
