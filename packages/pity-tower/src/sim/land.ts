import { pick, roll, whole, type Dice } from './random'

/**
 * The ground: two gates on the left, one tower on the right, and a road from
 * each gate that becomes one road halfway.
 *
 * All of it grows from the seed and never changes during a night, so it is not
 * part of the game's state: whoever has the seed has the land.
 */
export const WIDE = 17
export const HIGH = 11
const MIDDLE = 5
const MEET = 9

export type Cell = readonly [x: number, y: number]
export type Ground = 'free' | 'road' | 'pool' | 'glow' | 'tower'
/** A road, as the cells it goes through, gate first and tower last. */
export type Road = { cells: Cell[]; long: number }
export type Land = {
  seed: number
  ground: Ground[]
  roads: [Road, Road]
  /** From which cell of its road each gate's guests walk where the other gate's do too. */
  shared: [number, number]
  tower: Cell
}

export const at = (x: number, y: number): number => y * WIDE + x
export const inside = (x: number, y: number): boolean => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < WIDE && y < HIGH

/** Walks right, and up or down every second or third column, never leaving its band. */
function wander(dice: Dice, from: Cell, untilX: number, low: number, high: number): Cell[] {
  const cells: Cell[] = [from]
  let [x, y] = from
  const step = (dx: number, dy: number) => {
    x += dx
    y += dy
    cells.push([x, y])
  }
  while (x < untilX) {
    const left = untilX - x
    // Never one column from the end: two lanes would touch, with no room for a tower between them.
    for (let ahead = left <= 3 ? left : left === 4 ? 2 : whole(dice, 2, 3); ahead > 0; ahead -= 1) step(1, 0)
    if (x >= untilX) break
    const rows = Array.from({ length: high - low + 1 }, (_, index) => low + index).filter((row) => Math.abs(row - y) >= 2)
    const to = pick(dice, rows)
    while (y !== to) step(0, Math.sign(to - y))
  }
  return cells
}

function lead(cells: Cell[], toY: number): Cell[] {
  const [x, from] = cells[cells.length - 1]
  const more: Cell[] = []
  for (let y = from; y !== toY; ) {
    y += Math.sign(toY - y)
    more.push([x, y])
  }
  return [...cells, ...more]
}

function draft(dice: Dice): Land | null {
  const upper = lead(wander(dice, [0, whole(dice, 0, 4)], MEET, 0, 3), MIDDLE)
  const lower = lead(wander(dice, [0, whole(dice, 6, 10)], MEET, 7, 10), MIDDLE)
  const last = wander(dice, [MEET, MIDDLE], WIDE - 1, 1, HIGH - 2).slice(1)
  const roads = [upper, lower].map((cells) => [...cells, ...last]) as [Cell[], Cell[]]
  const [a, b] = roads.map((cells) => cells.length)
  // Long enough to be worth defending, and no gate that is simply the short cut.
  if (Math.min(a, b) < 32 || Math.max(a, b) > 46 || Math.abs(a - b) > 6) return null
  const tower = last[last.length - 1]
  const ground: Ground[] = Array.from({ length: WIDE * HIGH }, () => 'free')
  for (const cells of roads) for (const [x, y] of cells) ground[at(x, y)] = 'road'
  for (const y of [tower[1] - 1, tower[1], tower[1] + 1]) if (inside(tower[0], y)) ground[at(tower[0], y)] = 'tower'
  return {
    seed: 0,
    ground,
    roads: [{ cells: roads[0], long: a - 1 }, { cells: roads[1], long: b - 1 }],
    shared: [upper.length - 1, lower.length - 1],
    tower,
  }
}

const besideRoad = (land: Land, x: number, y: number): boolean =>
  [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inside(x + dx, y + dy) && land.ground[at(x + dx, y + dy)] === 'road')

function grow(seed: number): Land {
  const dice: Dice = { rng: Math.imul(seed + 1, 0x9e3779b1) >>> 0 }
  let land = draft(dice)
  while (!land) land = draft(dice)
  land.seed = seed
  const free = land.ground.flatMap((kind, index) => (kind === 'free' ? [[index % WIDE, Math.floor(index / WIDE)] as Cell] : []))
  // Water where nobody would have built anyway, mostly, and a few tiles everybody wants.
  for (const [x, y] of free) if (!besideRoad(land, x, y) ? roll(dice) < 0.3 : roll(dice) < 0.05) land.ground[at(x, y)] = 'pool'
  const good = free.filter(([x, y]) => land.ground[at(x, y)] === 'free' && besideRoad(land, x, y))
  for (let left = 5; left > 0 && good.length > 0; left -= 1) {
    const [[x, y]] = good.splice(whole(dice, 0, good.length - 1), 1)
    land.ground[at(x, y)] = 'glow'
  }
  return land
}

/** The last few lands asked for. A page has one or two: the one played, and the one on the cover. */
const grown = new Map<number, Land>()
export function landOf(seed: number): Land {
  const known = grown.get(seed)
  if (known) return known
  const land = grow(seed)
  if (grown.size > 6) grown.delete(grown.keys().next().value!)
  grown.set(seed, land)
  return land
}

export const mayStand = (land: Land, x: number, y: number): boolean => inside(x, y) && (land.ground[at(x, y)] === 'free' || land.ground[at(x, y)] === 'glow')

/** Where somebody is who has come this far along. Flying, they cut every corner. */
export function spotOn(land: Land, gate: 0 | 1, along: number, flies: boolean): [number, number] {
  const { cells, long } = land.roads[gate]
  if (flies) {
    const share = Math.max(0, Math.min(1, along / flightOf(land, gate)))
    const [x, y] = cells[0]
    return [x + (land.tower[0] - x) * share, y + (land.tower[1] - y) * share]
  }
  const from = Math.max(0, Math.min(long - 1, Math.floor(along)))
  const [ax, ay] = cells[from]
  const [bx, by] = cells[from + 1]
  // Below zero is a queue outside the gate.
  const share = Math.min(1, along - from)
  return [ax + (bx - ax) * share, ay + (by - ay) * share]
}

export function flightOf(land: Land, gate: 0 | 1): number {
  const [x, y] = land.roads[gate].cells[0]
  const [dx, dy] = [land.tower[0] - x, land.tower[1] - y]
  return Math.sqrt(dx * dx + dy * dy)
}
export const lengthOf = (land: Land, gate: 0 | 1, flies: boolean): number => (flies ? flightOf(land, gate) : land.roads[gate].long)
