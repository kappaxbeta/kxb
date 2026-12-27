/**
 * A small seeded generator (mulberry32).
 *
 * The whole course is drawn from one of these, so a seed is a course: a test
 * can run the same one twice, and a fall can be looked at again.
 */
export type Random = () => number

export function seeded(seed: number): Random {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const freshSeed = () => Math.floor(Math.random() * 2 ** 31)
export const between = (random: Random, low: number, high: number) => low + random() * (high - low)
export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
export const mix = (from: number, to: number, at: number) => from + (to - from) * at
