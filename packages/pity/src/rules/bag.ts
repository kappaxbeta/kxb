import { KINDS, type Kind } from './pieces'

/**
 * What comes next: all seven in a random order, then all seven again.
 *
 * Not a die roll per piece. A fair die goes twenty pieces without a long one
 * often enough that losing feels like the game's fault, and a shuffled bag caps
 * the wait at twelve.
 *
 * The seed is carried in and out rather than held here, so a game is a value: the
 * same seed deals the same pieces, which is what makes a whole run testable.
 */

/** mulberry32. One number of state, and good enough to shuffle seven things. */
function roll(seed: number): [value: number, next: number] {
  const next = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(next ^ (next >>> 15), 1 | next)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next]
}

export function shuffledBag(seed: number): [bag: Kind[], seed: number] {
  const bag = [...KINDS]
  let at = seed
  for (let i = bag.length - 1; i > 0; i--) {
    const [value, next] = roll(at)
    at = next
    const j = Math.floor(value * (i + 1))
    ;[bag[i], bag[j]] = [bag[j], bag[i]]
  }
  return [bag, at]
}

/** Keep at least a bag's worth queued, so the preview never runs dry. */
export function topUp(queue: Kind[], seed: number): [queue: Kind[], seed: number] {
  if (queue.length >= KINDS.length) return [queue, seed]
  const [bag, next] = shuffledBag(seed)
  return [[...queue, ...bag], next]
}
