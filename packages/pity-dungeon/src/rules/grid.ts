/** The floor of a room: seven by seven, which is all a thumb can reach and an eye can read. */
export const SIZE = 7
export interface Spot {
  x: number
  y: number
}

/** You come in at the bottom, and the way on is at the top. */
export const START: Spot = { x: 3, y: SIZE - 1 }

export const DIRS: readonly Spot[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
]
export const CORNERS: readonly Spot[] = [
  { x: 1, y: -1 },
  { x: 1, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: -1 },
]

export const same = (a: Spot, b: Spot) => a.x === b.x && a.y === b.y
export const plus = (a: Spot, d: Spot, times = 1): Spot => ({ x: a.x + d.x * times, y: a.y + d.y * times })
export const inside = ({ x, y }: Spot) => x >= 0 && y >= 0 && x < SIZE && y < SIZE
export const indexOf = ({ x, y }: Spot) => y * SIZE + x
export const spotOf = (index: number): Spot => ({ x: index % SIZE, y: Math.floor(index / SIZE) })
/** Steps, going round nothing. */
export const steps = (a: Spot, b: Spot) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
/** Tiles, counting a corner as next door. */
export const reach = (a: Spot, b: Spot) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
export const ALL: readonly Spot[] = Array.from({ length: SIZE * SIZE }, (_, index) => spotOf(index))

/** How far every tile is from `to`, on foot; Infinity where nobody can walk. */
export function distances(to: Spot, shut: (spot: Spot) => boolean): number[] {
  const far = new Array<number>(SIZE * SIZE).fill(Infinity)
  far[indexOf(to)] = 0
  const queue = [to]
  for (let head = 0; head < queue.length; head++) {
    const here = queue[head]
    for (const dir of DIRS) {
      const next = plus(here, dir)
      if (!inside(next) || shut(next) || far[indexOf(next)] < Infinity) continue
      far[indexOf(next)] = far[indexOf(here)] + 1
      queue.push(next)
    }
  }
  return far
}
