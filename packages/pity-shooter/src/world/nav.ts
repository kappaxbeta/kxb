import type { Cover } from './cover'
import { heightAt, HALF, type Ground, type Point } from './ground'
import { RIM } from './land'

/**
 * Where you can walk, as a grid a bot can search.
 *
 * Two-metre cells. A step to a neighbour is allowed when feet could make it:
 * anything downhill, and uphill only as steep as a run or as high as a jump.
 * So the graph is one-way at a cliff, which is the truth about cliffs.
 *
 * It does two jobs. The generator asks it which cells are properly part of the
 * island (you can get there *and* get back), so no pickup ever sits on a ledge
 * nobody can reach; and the bots ask it for a way to somewhere.
 */

const CELL = 2
export const SPAN = (HALF * 2) / CELL
const COUNT = SPAN * SPAN
const JUMP = 1.15
const CLIMB = 1.1
const DROP = 14

export type Nav = {
  heights: Float32Array
  open: Uint8Array
  /** Eight bits per cell, one per neighbour in `STEPS`: may you go that way? */
  ways: Uint8Array
}

const STEPS: readonly (readonly [number, number, number])[] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.4142],
  [-1, 1, 1.4142],
  [1, -1, 1.4142],
  [-1, -1, 1.4142],
]

export const cellAt = (x: number, z: number): number => {
  const column = Math.min(SPAN - 1, Math.max(0, Math.floor((x + HALF) / CELL)))
  const row = Math.min(SPAN - 1, Math.max(0, Math.floor((z + HALF) / CELL)))
  return row * SPAN + column
}

export const middleOf = (cell: number): Point => ({
  x: (cell % SPAN) * CELL - HALF + CELL / 2,
  z: Math.floor(cell / SPAN) * CELL - HALF + CELL / 2,
})

/** Walks the line in half-metre strides and says whether any of it is too much to climb. */
function climbable(ground: Ground, a: Point, b: Point, long: number): boolean {
  const strides = Math.ceil((long * CELL) / 0.5)
  let last = heightAt(ground, a.x, a.z)
  const start = last
  let steep = false
  for (let stride = 1; stride <= strides; stride += 1) {
    const t = stride / strides
    const next = heightAt(ground, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)
    if (next - last > CLIMB * 0.5) steep = true
    last = next
  }
  const rise = last - start
  if (rise < -DROP) return false
  return !steep || rise <= JUMP
}

export function buildNav(ground: Ground, covers: readonly Cover[]): Nav {
  const heights = new Float32Array(COUNT)
  const open = new Uint8Array(COUNT)
  const ways = new Uint8Array(COUNT)
  for (let cell = 0; cell < COUNT; cell += 1) {
    const at = middleOf(cell)
    heights[cell] = heightAt(ground, at.x, at.z)
    if (at.x * at.x + at.z * at.z < (RIM - 1) * (RIM - 1)) open[cell] = 1
  }
  for (const cover of covers) {
    const reach = cover.r + 0.55
    for (let cell = 0; cell < COUNT; cell += 1) {
      const at = middleOf(cell)
      if ((at.x - cover.x) ** 2 + (at.z - cover.z) ** 2 < reach * reach) open[cell] = 0
    }
  }
  for (let cell = 0; cell < COUNT; cell += 1) {
    if (!open[cell]) continue
    const from = middleOf(cell)
    STEPS.forEach(([dx, dz, long], bit) => {
      const next = neighbour(cell, dx, dz)
      if (next < 0 || !open[next]) return
      // A diagonal may not squeeze between two blocked cells.
      if (dx !== 0 && dz !== 0 && (!open[neighbour(cell, dx, 0)] || !open[neighbour(cell, 0, dz)])) return
      if (climbable(ground, from, middleOf(next), long)) ways[cell] |= 1 << bit
    })
  }
  return { heights, open, ways }
}

function neighbour(cell: number, dx: number, dz: number): number {
  const column = (cell % SPAN) + dx
  const row = Math.floor(cell / SPAN) + dz
  return column < 0 || row < 0 || column >= SPAN || row >= SPAN ? -1 : row * SPAN + column
}

/** Everything you can get to from here, or (backwards) everything that can get to here. */
function flood(nav: Nav, root: number, backwards: boolean): Uint8Array<ArrayBuffer> {
  const seen = new Uint8Array(COUNT)
  const queue = [root]
  seen[root] = 1
  for (let at = 0; at < queue.length; at += 1) {
    const cell = queue[at]
    STEPS.forEach(([dx, dz], bit) => {
      const next = neighbour(cell, dx, dz)
      if (next < 0 || seen[next]) return
      // Bits come in opposite pairs along each axis; the way back is looked up from the far side.
      const allowed = backwards
        ? STEPS.some(([ox, oz], back) => ox === -dx && oz === -dz && (nav.ways[next] & (1 << back)) !== 0)
        : (nav.ways[cell] & (1 << bit)) !== 0
      if (!allowed) return
      seen[next] = 1
      queue.push(next)
    })
  }
  return seen
}

/**
 * The part of the island that is one place: from any cell in it you can walk
 * to any other. The biggest of a handful of guesses, tried from the middle out.
 */
export function mainland(nav: Nav): Uint8Array {
  let best = new Uint8Array(COUNT)
  let size = 0
  let tries = 0
  for (let cell = Math.floor(COUNT / 2 + SPAN / 2); tries < 14; cell = (cell + 1103) % COUNT) {
    if (!nav.open[cell] || best[cell]) {
      tries += 0.05
      continue
    }
    tries += 1
    const out = flood(nav, cell, false)
    const back = flood(nav, cell, true)
    let count = 0
    for (let at = 0; at < COUNT; at += 1) {
      out[at] = out[at] & back[at]
      count += out[at]
    }
    if (count > size) {
      best = out
      size = count
    }
    if (size > COUNT * 0.4) break
  }
  return best
}

// One set of scratch arrays: a search is over before the next begins.
const cost = new Float32Array(COUNT)
const came = new Int32Array(COUNT)
const stamp = new Uint32Array(COUNT)
const shut = new Uint32Array(COUNT)
let round = 0

/** A* from one place to another, as points to walk through. Empty when there is no way. */
export function findWay(nav: Nav, from: Point, to: Point): Point[] {
  const start = nearestOpen(nav, cellAt(from.x, from.z))
  const goal = nearestOpen(nav, cellAt(to.x, to.z))
  if (start < 0 || goal < 0) return []
  round += 1
  const goalAt = middleOf(goal)
  const guess = (cell: number) => {
    const at = middleOf(cell)
    return Math.sqrt((at.x - goalAt.x) ** 2 + (at.z - goalAt.z) ** 2) / CELL
  }
  const heap: { cell: number; f: number }[] = [{ cell: start, f: guess(start) }]
  cost[start] = 0
  stamp[start] = round
  came[start] = -1
  while (heap.length > 0) {
    const { cell } = pop(heap)
    if (shut[cell] === round) continue
    shut[cell] = round
    if (cell === goal) return trace(goal)
    for (let bit = 0; bit < STEPS.length; bit += 1) {
      if ((nav.ways[cell] & (1 << bit)) === 0) continue
      const [dx, dz, long] = STEPS[bit]
      const next = neighbour(cell, dx, dz)
      if (shut[next] === round) continue
      const climb = Math.max(0, nav.heights[next] - nav.heights[cell])
      const total = cost[cell] + long + climb * 0.5
      if (stamp[next] === round && cost[next] <= total) continue
      cost[next] = total
      stamp[next] = round
      came[next] = cell
      push(heap, { cell: next, f: total + guess(next) })
    }
  }
  return []
}

function trace(goal: number): Point[] {
  const way: Point[] = []
  for (let cell = goal; cell >= 0; cell = came[cell]) way.push(middleOf(cell))
  return way.reverse()
}

function nearestOpen(nav: Nav, cell: number): number {
  if (nav.open[cell]) return cell
  for (const [dx, dz] of STEPS) {
    const next = neighbour(cell, dx, dz)
    if (next >= 0 && nav.open[next]) return next
  }
  return -1
}

type Entry = { cell: number; f: number }

function push(heap: Entry[], entry: Entry): void {
  heap.push(entry)
  let at = heap.length - 1
  while (at > 0) {
    const up = (at - 1) >> 1
    if (heap[up].f <= heap[at].f) return
    ;[heap[up], heap[at]] = [heap[at], heap[up]]
    at = up
  }
}

function pop(heap: Entry[]): Entry {
  const top = heap[0]
  const last = heap.pop()!
  if (heap.length === 0) return top
  heap[0] = last
  let at = 0
  for (;;) {
    let least = at
    for (const child of [at * 2 + 1, at * 2 + 2]) {
      if (child < heap.length && heap[child].f < heap[least].f) least = child
    }
    if (least === at) return top
    ;[heap[least], heap[at]] = [heap[at], heap[least]]
    at = least
  }
}
