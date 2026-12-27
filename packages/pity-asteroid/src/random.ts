/**
 * A small seeded generator (mulberry32).
 *
 * The game draws every random thing - how a rock is cut, where it drifts,
 * where a warp lands - from one of these, so a test can play the same game
 * twice and get the same answer. The picture's own sparkle (stars, sparks)
 * uses `Math.random`, because nothing should ever depend on it.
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
