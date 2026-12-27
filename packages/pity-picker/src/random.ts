/**
 * Seeded randomness, so a maze is a number.
 *
 * Pity golf's argument, in a maze: everything the generator decides is drawn
 * from one of these and never from Math.random, so the same code grows the same
 * maze on a phone and a laptop and "try MAZE K3F9Q" means something. A code is
 * the seed in base 36, five characters a person can read out loud.
 *
 * A copy of golf's few lines rather than an import: that package brings
 * three.js with it, and a 2D game has no business loading a renderer to roll a
 * die.
 */

export type Random = () => number

/** mulberry32: tiny, fast, and plenty for corridors. */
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

/** A whole number from 0 up to, not including, `n`. */
export function below(random: Random, n: number): number {
  return Math.floor(random() * n)
}

/** Five base-36 characters cover 60 million mazes. */
export const CODE_SPACE = 36 ** 5

export function mazeCode(seed: number): string {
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

/**
 * The maze after this one. Level n of a run is its own seed, so a run that
 * started on a shared code is the same run all the way down, not just the
 * first screen of it.
 */
export function nextSeed(seed: number, level: number): number {
  return (seed + level * 7919) % CODE_SPACE
}
