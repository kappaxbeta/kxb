/**
 * Seeded randomness, so a set of towers is a number.
 *
 * Everything the generator decides is drawn from one of these, never from
 * Math.random: the same seed has to grow the same three towers on a phone and a
 * laptop, today and next week, or "send me those towers" means nothing. A
 * tower code is the seed written in base 36, five characters a person can
 * read out loud.
 */

export type Random = () => number

/** mulberry32: tiny, fast, and good enough for girders. */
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

export function between(random: Random, low: number, high: number): number {
  return low + random() * (high - low)
}

export function sign(random: Random): number {
  return random() < 0.5 ? -1 : 1
}

/** Five base-36 characters cover 60 million sets of towers; plenty. */
const CODE_SPACE = 36 ** 5

export function towerCode(seed: number): string {
  return (seed % CODE_SPACE).toString(36).toUpperCase().padStart(5, '0')
}

/** A typed-in code back to its seed; anything unreadable is hashed rather than refused. */
export function seedFromCode(code: string): number {
  const clean = code.trim().toLowerCase()
  if (/^[0-9a-z]{1,5}$/.test(clean)) return parseInt(clean, 36)
  let hash = 2166136261
  for (let index = 0; index < clean.length; index += 1) hash = Math.imul(hash ^ clean.charCodeAt(index), 16777619)
  return (hash >>> 0) % CODE_SPACE
}

export function freshSeed(): number {
  return Math.floor(Math.random() * CODE_SPACE)
}
