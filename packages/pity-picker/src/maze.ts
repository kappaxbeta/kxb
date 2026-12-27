import { CX, DIRS, DOOR, DX, DY, FLOOR, H, NEST, W, WALL, index, kindAt, wrapX, type Tile } from './grid'
import { below, seeded, type Random } from './random'

/**
 * Growing a maze from a seed.
 *
 * ---------------------------------------------------------------------------
 * The shape every maze shares
 * ---------------------------------------------------------------------------
 * A nest in the middle with one door on top, a corridor ringing it, the picker
 * starting just under it, and - on most seeds - a tunnel row whose two ends are
 * the same corridor. Everything else is grown, and grown on the left half only:
 * the right is its mirror, because an arcade maze you can read at a glance is
 * a symmetric one, and a lopsided maze reads as a bug.
 *
 * ---------------------------------------------------------------------------
 * How it is grown
 * ---------------------------------------------------------------------------
 * 1. A recursive backtracker over the corridor lattice of the left half, with
 *    the nest's cells held back so it walks around them. That is a perfect
 *    maze: every corridor reachable, exactly one way between any two.
 * 2. Mirror it, and open a few doors across the middle.
 * 3. Knock a few more walls out for loops, then *braid*: every dead end gets a
 *    wall knocked through. A chase in a maze with dead ends is a chase you lose
 *    by walking into one, which is a maze's fault and not the player's.
 * 4. Anything the picker cannot reach from the start goes back to wall, so a
 *    maze can always be picked clean.
 *
 * ./maze.test.ts holds all four to it across a few hundred seeds.
 */

export interface Maze {
  seed: number
  tiles: Uint8Array
  /** The row whose ends wrap, or null on a seed without one. */
  tunnel: number | null
  start: Tile
  /** On the ring, right above the door: where a glitch stands once it is out. */
  exit: Tile
  door: Tile
  /** Where each of the four glitches waits to be let out. */
  homes: readonly Tile[]
  /** Per tile: 0 nothing, 1 a shard, 2 a prism. What a fresh maze starts with. */
  pickups: Uint8Array
  /** Glitch steps to the exit, from anywhere a glitch can stand. */
  toExit: Int16Array
  /** Glitch steps to the middle of the nest - the way home for a picked glitch. */
  toNest: Int16Array
}

export const SHARD = 1
export const PRISM = 2

/** The ring round the nest, on corridor lines. */
const RING = { left: 5, right: W - 1 - 5, top: 7, bottom: 15 }
/** The nest's own walls, one in from the ring. */
const NEST_BOX = { left: 6, right: W - 1 - 6, top: 8, bottom: 14 }
const START: Tile = { x: CX, y: 17 }
const EXIT: Tile = { x: CX, y: RING.top }
const DOOR_AT: Tile = { x: CX, y: NEST_BOX.top }
const NEST_MIDDLE: Tile = { x: CX, y: 11 }
const TUNNEL_ROW = 11

const odd = (n: number) => n % 2 === 1
const inBox = (x: number, y: number, box: { left: number; right: number; top: number; bottom: number }) =>
  x >= box.left && x <= box.right && y >= box.top && y <= box.bottom

export function growMaze(seed: number): Maze {
  const random = seeded(seed)
  const tiles = new Uint8Array(W * H).fill(WALL)
  /** Walls nothing may knock through: the border, the nest, the lattice's posts. */
  const locked = new Uint8Array(W * H)

  const set = (x: number, y: number, kind: number) => {
    tiles[index(x, y)] = kind
  }
  /** Set a tile and its mirror. */
  const both = (x: number, y: number, kind: number) => {
    set(x, y, kind)
    set(W - 1 - x, y, kind)
  }

  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const border = x === 0 || y === 0 || x === W - 1 || y === H - 1
      const post = !odd(x) && !odd(y)
      if (border || post || (inBox(x, y, NEST_BOX) && !inBox(x, y, { left: 7, right: W - 8, top: 9, bottom: 13 })))
        locked[index(x, y)] = 1
    }
  }
  // Either side of the start's short corridor up to the ring: opening these
  // would make a two-by-two room under the nest.
  locked[index(CX - 1, START.y - 1)] = 1
  locked[index(CX + 1, START.y - 1)] = 1

  carveLeftHalf(random, set)

  // Mirror, then let the middle column through here and there.
  for (let y = 0; y < H; y += 1) for (let x = 0; x < CX; x += 1) set(W - 1 - x, y, tiles[index(x, y)])
  for (let y = 1; y < H - 1; y += 2) {
    if (y >= RING.top && y <= RING.bottom) continue
    if (random() < 0.35) set(CX, y, FLOOR)
  }

  // The ring, the nest inside it, and the way from the start up to them.
  for (let x = RING.left; x <= RING.right; x += 1) {
    set(x, RING.top, FLOOR)
    set(x, RING.bottom, FLOOR)
  }
  for (let y = RING.top; y <= RING.bottom; y += 1) {
    set(RING.left, y, FLOOR)
    set(RING.right, y, FLOOR)
  }
  for (let y = NEST_BOX.top; y <= NEST_BOX.bottom; y += 1)
    for (let x = NEST_BOX.left; x <= NEST_BOX.right; x += 1)
      set(x, y, inBox(x, y, { left: 7, right: W - 8, top: 9, bottom: 13 }) ? NEST : WALL)
  set(DOOR_AT.x, DOOR_AT.y, DOOR)
  set(START.x, START.y, FLOOR)
  set(START.x, START.y - 1, FLOOR)

  // The ring's other ways out: at least one up and one to the side.
  const top = [RING.left, RING.left + 2, RING.left + 4].map((x) => ({ x, y: RING.top - 1 }))
  const side = [7, 9, 11, 13, 15].map((y) => ({ x: RING.left - 1, y }))
  const bottom = [RING.left, RING.left + 2].map((x) => ({ x, y: RING.bottom + 1 }))
  for (const group of [top, side, bottom]) for (const wall of group) if (random() < 0.3) both(wall.x, wall.y, FLOOR)
  const anyTop = top[below(random, top.length)]
  const anySide = side[below(random, side.length)]
  both(anyTop.x, anyTop.y, FLOOR)
  both(anySide.x, anySide.y, FLOOR)

  const tunnel = random() < 0.6 ? TUNNEL_ROW : null
  if (tunnel !== null) for (let x = 0; x < RING.left; x += 1) both(x, tunnel, FLOOR)

  const floor = (x: number, y: number) => kindAt(tiles, x, y) === FLOOR
  const knockable = (x: number, y: number) =>
    x > 0 && x < W - 1 && y > 0 && y < H - 1 && !locked[index(x, y)] && kindAt(tiles, x, y) === WALL

  // A few loops for free: walls with a corridor either side of them.
  for (let y = 1; y < H - 1; y += 1) {
    for (let x = 1; x <= CX; x += 1) {
      if (!knockable(x, y)) continue
      const across = floor(x - 1, y) && floor(x + 1, y)
      const along = floor(x, y - 1) && floor(x, y + 1)
      if ((across || along) && random() < 0.1) both(x, y, FLOOR)
    }
  }

  // Braid: no dead ends.
  for (let pass = 0; pass < 6; pass += 1) {
    let changed = false
    for (let y = 1; y < H - 1; y += 1) {
      for (let x = 1; x <= CX; x += 1) {
        if (!floor(x, y) || exits(tiles, x, y) >= 2) continue
        const through = DIRS.filter((dir) => knockable(x + DX[dir], y + DY[dir]) && floor(x + 2 * DX[dir], y + 2 * DY[dir]))
        if (!through.length) continue
        const dir = through[below(random, through.length)]
        both(x + DX[dir], y + DY[dir], FLOOR)
        changed = true
      }
    }
    if (!changed) break
  }

  // Whatever the picker cannot reach is not part of the maze.
  const reach = distances(tiles, START, (kind) => kind === FLOOR)
  for (let i = 0; i < tiles.length; i += 1) if (tiles[i] === FLOOR && reach[i] < 0) tiles[i] = WALL

  const pickups = new Uint8Array(W * H)
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      if (!floor(x, y)) continue
      if (x === START.x && y === START.y) continue
      if (x === EXIT.x && y === EXIT.y) continue
      if (tunnel === y && (x < RING.left - 1 || x > RING.right + 1)) continue
      pickups[index(x, y)] = SHARD
    }
  }
  const high = [1, 3, 5][below(random, 3)]
  const low = [17, 19, 21][below(random, 3)]
  for (const y of [high, low]) {
    pickups[index(1, y)] = PRISM
    pickups[index(W - 2, y)] = PRISM
  }

  const glitchy = (kind: number) => kind !== WALL
  return {
    seed,
    tiles,
    tunnel,
    start: START,
    exit: EXIT,
    door: DOOR_AT,
    homes: [EXIT, { x: CX - 2, y: NEST_MIDDLE.y }, NEST_MIDDLE, { x: CX + 2, y: NEST_MIDDLE.y }],
    pickups,
    toExit: distances(tiles, EXIT, glitchy),
    toNest: distances(tiles, NEST_MIDDLE, glitchy),
  }
}

/**
 * Step 1: a perfect maze over the left half's corridor lattice (odd x, odd y,
 * up to the middle), walking round the nest's cells.
 */
function carveLeftHalf(random: Random, set: (x: number, y: number, kind: number) => void) {
  const held = (x: number, y: number) => inBox(x, y, RING)
  const seen = new Set<number>()
  const stack: [number, number][] = [[1, 1]]
  seen.add(index(1, 1))
  set(1, 1, FLOOR)
  while (stack.length) {
    const [x, y] = stack[stack.length - 1]
    const next = DIRS.map((dir) => [x + DX[dir] * 2, y + DY[dir] * 2, dir] as const).filter(
      ([nx, ny]) => nx >= 1 && nx < CX && ny >= 1 && ny < H - 1 && !held(nx, ny) && !seen.has(index(nx, ny)),
    )
    if (!next.length) {
      stack.pop()
      continue
    }
    const [nx, ny, dir] = next[below(random, next.length)]
    set(x + DX[dir], y + DY[dir], FLOOR)
    set(nx, ny, FLOOR)
    seen.add(index(nx, ny))
    stack.push([nx, ny])
  }
}

/** How many ways out of a corridor tile, counting the tunnel's wrap. */
export function exits(tiles: Uint8Array, x: number, y: number): number {
  return DIRS.filter((dir) => kindAt(tiles, x + DX[dir], y + DY[dir]) === FLOOR).length
}

/** Breadth-first steps from `from` to every tile `passable` lets through; -1 where it cannot. */
export function distances(tiles: Uint8Array, from: Tile, passable: (kind: number) => boolean): Int16Array {
  const out = new Int16Array(W * H).fill(-1)
  const queue = [from.x, from.y]
  out[index(from.x, from.y)] = 0
  for (let head = 0; head < queue.length; head += 2) {
    const x = queue[head]
    const y = queue[head + 1]
    const d = out[index(x, y)]
    for (const dir of DIRS) {
      const nx = wrapX(x + DX[dir])
      const ny = y + DY[dir]
      if (ny < 0 || ny >= H) continue
      const i = index(nx, ny)
      if (out[i] >= 0 || !passable(tiles[i])) continue
      out[i] = d + 1
      queue.push(nx, ny)
    }
  }
  return out
}
