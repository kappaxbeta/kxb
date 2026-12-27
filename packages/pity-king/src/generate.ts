import { between, type Random, seeded, sign } from './random'
import {
  GAP,
  GIRDERS,
  HALF,
  KING_X,
  LEDGE_HALF,
  SLOPE,
  STOREY,

  surfaceY,
  type Girder,
  type Ladder,
  type Tower,
} from './tower'

/**
 * Three towers from one seed.
 *
 * The shape is always the same climb - a flat floor, five sloped girders
 * zig-zagging up, the king on the last, the crown's ledge above him - and the
 * seed decides everything you actually have to read: how steep each girder is,
 * where the ladders stand and how many there are, which end of the ledge you
 * arrive at, where the prism floats.
 *
 * The ladders are the route, so they are placed with two rules: never so near
 * an end that a ring dropping through the gap lands on your head as you step
 * off, and never straight above the ladder you just came up - every storey
 * makes you walk some of it, which is the whole game. Later towers get fewer
 * ladders, so the walking gets longer as the rings get faster (./pity).
 */

/** Which way a sloped girder falls: away from the king on top, alternating down. */
function falls(k: number): number {
  return (GIRDERS - 1 - k) % 2 === 0 ? 1 : -1
}

function girder(k: number, random: Random): Girder {
  if (k === 0) return { index: 0, x0: -HALF, x1: HALF, y0: 0, y1: 0 }
  const base = k * STOREY
  const drop = SLOPE * between(random, 0.8, 1.25)
  return falls(k) > 0
    ? { index: k, x0: -HALF, x1: HALF - GAP, y0: base + drop / 2, y1: base - drop / 2 }
    : { index: k, x0: -HALF + GAP, x1: HALF, y0: base - drop / 2, y1: base + drop / 2 }
}

/** An x on both girders, clear of the ends, the king, and the ladders already placed nearby. */
function placeLadder(lower: Girder, upper: Girder, random: Random, avoid: number[], spacing: number): number {
  let low = Math.max(lower.x0, upper.x0) + 0.9
  const high = Math.min(lower.x1, upper.x1) - 0.9
  if (upper.index === GIRDERS - 1) low = Math.max(low, KING_X + 1.8)
  // The candidate furthest from everything it should avoid, found by sampling:
  // the first that clears `spacing` wins, else the best of the lot.
  let best = (low + high) / 2
  let bestGap = -Infinity
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const x = between(random, low, high)
    const gap = Math.min(Infinity, ...avoid.map((other) => Math.abs(other - x)))
    if (gap >= spacing) return Math.round(x * 20) / 20
    if (gap > bestGap) {
      best = x
      bestGap = gap
    }
  }
  return Math.round(best * 20) / 20
}

function ladder(x: number, lower: Girder, upper: Girder): Ladder {
  return { x, from: lower.index, to: upper.index, bottom: surfaceY(lower, x), top: surfaceY(upper, x) }
}

export function generateTower(seed: number, index: number): Tower {
  const random = seeded((seed ^ Math.imul(index + 1, 0x9e3779b9)) >>> 0)
  const girders = Array.from({ length: GIRDERS }, (_, k) => girder(k, random))
  const ladders: Ladder[] = []

  for (let k = 0; k < GIRDERS - 1; k += 1) {
    const lower = girders[k]
    const upper = girders[k + 1]
    // The ladders that arrive on `lower` from below: do not stack on them.
    const arriving = ladders.filter((one) => one.to === k).map((one) => one.x)
    const count = index === 0 || random() < 0.45 ? 2 : 1
    const here: number[] = []
    for (let n = 0; n < count; n += 1) {
      const x = placeLadder(lower, upper, random, [...arriving, ...here], here.length ? 3 : 1.8)
      here.push(x)
      ladders.push(ladder(x, lower, upper))
    }
  }

  // The ledge above the king, and the last ladder up to it at one end.
  const top = girders[GIRDERS - 1]
  // Where the ledge sits and which end you arrive at: sampled until the last
  // ladder is clear of the ones arriving on the king's girder, like any other.
  const arriving = ladders.filter((one) => one.to === GIRDERS - 1).map((one) => one.x)
  let centre = 1.6
  let side = 1
  let clearest = -Infinity
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const at = Math.round(between(random, -0.2, 3.4) * 20) / 20
    const end = sign(random)
    const gap = Math.min(...arriving.map((x) => Math.abs(x - (at + end * (LEDGE_HALF - 0.45)))))
    if (gap > clearest) {
      centre = at
      side = end
      clearest = gap
    }
    if (gap >= 1.8) break
  }
  const ledgeY = (GIRDERS - 1) * STOREY + STOREY * 0.95
  const ledge: Girder = {
    index: GIRDERS,
    x0: centre - LEDGE_HALF,
    x1: centre + LEDGE_HALF,
    y0: ledgeY,
    y1: ledgeY,
    ledge: true,
  }
  girders.push(ledge)
  ladders.push(ladder(centre + side * (LEDGE_HALF - 0.45), top, ledge))

  // The prism floats over a girder halfway up, never on a ladder's foot.
  const shelf = girders[2 + Math.floor(random() * 2)]
  let prismX = between(random, shelf.x0 + 1.2, shelf.x1 - 1.2)
  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (ladders.every((one) => (one.from !== shelf.index && one.to !== shelf.index) || Math.abs(one.x - prismX) > 0.9)) break
    prismX = between(random, shelf.x0 + 1.2, shelf.x1 - 1.2)
  }

  const floor = girders[0]
  return {
    index,
    girders,
    ladders,
    start: { x: HALF - 1.4, y: surfaceY(floor, HALF - 1.4) },
    king: { x: KING_X, y: surfaceY(top, KING_X) },
    crown: { x: centre - side * 0.55, y: ledgeY },
    prism: { x: prismX, y: surfaceY(shelf, prismX) + 0.75 },
    tint: index,
  }
}

/** Three towers, each harder than the last. */
export const TOWERS = 3

export function generateRound(seed: number): Tower[] {
  return Array.from({ length: TOWERS }, (_, index) => generateTower(seed, index))
}

