/**
 * A small seeded generator (mulberry32).
 *
 * The game draws every random thing - which alien drops a bomb, how a shield
 * crumbles, what the prism is worth - from one of these, so a test can play
 * the same invasion twice and get the same answer. The picture's own sparkle
 * (stars, particles) uses `Math.random`, because nothing should ever depend
 * on it.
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
