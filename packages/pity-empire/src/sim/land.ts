import { between, heading, length, pick, roll, whole, type Dice } from './random'
import type { Trait } from './state'

/**
 * The ground of a planet: fifty-two cells a side, grown from its seed.
 *
 * Never saved, because the seed is. The citadel stands in the middle, the
 * fields it lives off lie within a walk of it, and the chasms never cut the
 * middle off from any edge, or a siege could not happen.
 */
export const SIDE = 52
export const PLAIN = 0
export const TREE = 1
export const STONE = 2
export const METAL = 3
export const GOLD = 4
export const VOID = 5

/** The citadel's corner cell, and the middle of it. */
export const KEEP_AT = 25
export const MIDDLE = KEEP_AT + 1.5
/** The citadel's middle cell, for whatever counts in whole ones. */
export const HALF = KEEP_AT + 1

export const cell = (x: number, y: number): number => y * SIDE + x
export const inside = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < SIDE && y < SIDE

const grown = new Map<string, Uint8Array>()
export function landOf(planet: { seed: number; trait: Trait }): Uint8Array {
  const key = `${planet.seed}:${planet.trait}`
  let land = grown.get(key)
  if (!land) {
    if (grown.size > 40) grown.clear()
    grown.set(key, (land = grow(planet.seed, planet.trait)))
  }
  return land
}

const FIELDS: Record<Trait, { stone: number; metal: number; gold: number; trees: number; chasms: number }> = {
  grove: { stone: 2, metal: 2, gold: 1, trees: 0.48, chasms: 4 },
  quarry: { stone: 4, metal: 2, gold: 1, trees: 0.3, chasms: 4 },
  forge: { stone: 2, metal: 4, gold: 1, trees: 0.26, chasms: 7 },
  vault: { stone: 2, metal: 2, gold: 3, trees: 0.26, chasms: 5 },
  eden: { stone: 2, metal: 2, gold: 2, trees: 0.4, chasms: 2 },
  dust: { stone: 3, metal: 3, gold: 1, trees: 0.24, chasms: 6 },
}

function grow(seed: number, trait: Trait): Uint8Array {
  const dice: Dice = { rng: seed >>> 0 }
  const land = new Uint8Array(SIDE * SIDE)
  const fields = FIELDS[trait]
  const woods = hills(dice)
  for (let y = 0; y < SIDE; y += 1) {
    for (let x = 0; x < SIDE; x += 1) {
      if (woods(x, y) < fields.trees && roll(dice) < 0.86 && away(x, y) > 4.2) land[cell(x, y)] = TREE
    }
  }
  // A wood close by, whatever the hills thought: nobody starts without planks.
  blob(dice, land, TREE, spot(dice, 6.5, 8), 24)

  const taken: [number, number][] = []
  const lay = (what: number, count: number) => {
    for (let index = 0; index < count; index += 1) {
      const at = clearSpot(dice, taken, index === 0 ? [6.5, 9.5] : [10, 21])
      taken.push(at)
      blob(dice, land, what, at, 12)
    }
  }
  lay(STONE, fields.stone)
  lay(METAL, fields.metal)
  lay(GOLD, fields.gold)

  for (let index = 0; index < fields.chasms; index += 1) {
    const before = land.slice()
    blob(dice, land, VOID, clearSpot(dice, taken, [10, 23]), whole(dice, 14, 30))
    if (!open(land)) land.set(before)
  }
  return land
}

const away = (x: number, y: number): number => length(x + 0.5 - MIDDLE, y + 0.5 - MIDDLE)

function spot(dice: Dice, near: number, far: number): [number, number] {
  const [x, y] = heading(roll(dice))
  const reach = between(dice, near, far)
  return [Math.round(MIDDLE + x * reach), Math.round(MIDDLE + y * reach)]
}

function clearSpot(dice: Dice, taken: readonly [number, number][], [near, far]: [number, number]): [number, number] {
  let best = spot(dice, near, far)
  let room = 0
  for (let tries = 0; tries < 24; tries += 1) {
    const at = spot(dice, near, far)
    const free = taken.reduce((least, one) => Math.min(least, length(one[0] - at[0], one[1] - at[1])), 99)
    if (free > room) [best, room] = [at, free]
    if (free > 7) break
  }
  return best
}

/** Grows a patch outwards from a cell, one neighbour at a time. The middle stays clear. */
function blob(dice: Dice, land: Uint8Array, what: number, from: [number, number], size: number): void {
  const edge: [number, number][] = [from]
  let laid = 0
  for (let tries = 0; tries < size * 8 && laid < size && edge.length > 0; tries += 1) {
    const [x, y] = pick(dice, edge)
    if (!inside(x, y) || away(x, y) < 4.6) {
      edge.splice(edge.findIndex((one) => one[0] === x && one[1] === y), 1)
      continue
    }
    const at = cell(x, y)
    if (what === VOID && (land[at] === STONE || land[at] === METAL || land[at] === GOLD)) continue
    if (land[at] !== what) {
      land[at] = what
      laid += 1
    }
    const [dx, dy] = pick(dice, [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
    edge.push([x + dx, y + dy])
  }
}

/** Smooth random hills between 0 and 1. */
function hills(dice: Dice): (x: number, y: number) => number {
  const wide = 11
  const knots = Array.from({ length: wide * wide }, () => roll(dice))
  const soft = (t: number) => t * t * (3 - 2 * t)
  return (x, y) => {
    const u = (x / SIDE) * (wide - 1)
    const v = (y / SIDE) * (wide - 1)
    const i = Math.floor(u)
    const j = Math.floor(v)
    const a = soft(u - i)
    const b = soft(v - j)
    const at = (p: number, q: number) => knots[Math.min(wide - 1, q) * wide + Math.min(wide - 1, p)]
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
  }
}

/** Can the middle of all four edges be reached from the citadel? */
function open(land: Uint8Array): boolean {
  const seen = new Uint8Array(land.length)
  const queue = [cell(KEEP_AT, KEEP_AT)]
  seen[queue[0]] = 1
  for (let head = 0; head < queue.length; head += 1) {
    const x = queue[head] % SIDE
    const y = (queue[head] - x) / SIDE
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!inside(x + dx, y + dy)) continue
      const next = cell(x + dx, y + dy)
      if (seen[next] || land[next] === VOID) continue
      seen[next] = 1
      queue.push(next)
    }
  }
  return SIDES.every(([x, y]) => seen[cell(x, y)] === 1)
}

/** Where an invasion may set down: north, east, south, west. */
export const SIDES: readonly [number, number][] = [
  [HALF, 1],
  [SIDE - 2, HALF],
  [HALF, SIDE - 2],
  [1, HALF],
]
