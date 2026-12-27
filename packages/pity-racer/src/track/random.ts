/**
 * Seeded randomness, so a course is a number.
 *
 * Everything the generator decides is drawn from one of these: two people in a
 * room are sent a seed, not a racetrack, and have to grow the same one. A
 * course code is the seed in base 36, five characters you can read out loud.
 */

export type Random = () => number

/** mulberry32: tiny, fast, integer all the way until the last divide. */
export function seeded(seed: number): Random {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const between = (random: Random, low: number, high: number): number => low + random() * (high - low)

export const pick = <T>(random: Random, from: readonly T[]): T =>
  from[Math.min(from.length - 1, Math.floor(random() * from.length))]

const CODE_SPACE = 36 ** 5

export const courseCode = (seed: number): string =>
  (seed % CODE_SPACE).toString(36).toUpperCase().padStart(5, '0')

/** A typed-in code back to its seed; anything unreadable is hashed rather than refused. */
export function seedFromCode(code: string): number {
  const clean = code.trim().toLowerCase()
  if (/^[0-9a-z]{1,5}$/.test(clean)) return parseInt(clean, 36)
  let hash = 2166136261
  for (let index = 0; index < clean.length; index += 1) hash = Math.imul(hash ^ clean.charCodeAt(index), 16777619)
  return (hash >>> 0) % CODE_SPACE
}

export const freshSeed = (): number => Math.floor(Math.random() * CODE_SPACE)
