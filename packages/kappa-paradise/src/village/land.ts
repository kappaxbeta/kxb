import { roll, upTo, type Dice } from './random'

/**
 * The land a village stands on, grown from its number.
 *
 * Never saved. A save holds what somebody did - what they planted, where the
 * bench went - and the river is put back from the seed every time, so a save
 * stays small and a land that learns a new trick does not need a migration.
 * The price is that nothing here may ever change for a number already given
 * out: move the square and every garden round it is suddenly on the path.
 *
 * Tiles are one unit. `x` runs east and `z` runs south, which is also how the
 * picture is drawn, so no file has to turn one into the other.
 */
export const WIDE = 40
export const DEEP = 32
/** How deep the woods round the village are. Nobody walks in them. */
export const WOODS = 2
/** The first row of beach, where it is narrowest. */
export const SHORE = 26

export type Ground = 'grass' | 'path' | 'sand' | 'water' | 'bridge' | 'floor'
export type HouseId = 'home' | 'west' | 'east'

export interface Plot {
  id: HouseId
  /** North-west tile of what the house stands on. */
  x: number
  z: number
  wide: number
  deep: number
  /** The tile you stand on to go in: the one south of the door. */
  door: { x: number; z: number }
}

export interface Block {
  what: 'stall' | 'well' | 'mill' | 'rock'
  x: number
  z: number
  wide: number
  deep: number
  /** Which of a few shapes, for the things that come in several. */
  sort: number
}

export interface Land {
  seed: number
  wide: number
  deep: number
  ground: Ground[]
  /** Tiles nothing can stand on or be put on, apart from water. */
  solid: boolean[]
  plots: Plot[]
  blocks: Block[]
  /** Where the stall keeper stands, facing the square. */
  counter: { x: number; z: number }
  /** Where a new villager first stands. */
  spawn: { x: number; z: number }
}

export const at = (land: { wide: number }, x: number, z: number): number => z * land.wide + x
export const inside = (land: { wide: number; deep: number }, x: number, z: number): boolean => x >= 0 && z >= 0 && x < land.wide && z < land.deep

const PLOTS: readonly Plot[] = [
  { id: 'home', x: 6, z: 8, wide: 3, deep: 3, door: { x: 7, z: 11 } },
  { id: 'west', x: 10, z: 20, wide: 3, deep: 3, door: { x: 11, z: 23 } },
  { id: 'east', x: 31, z: 8, wide: 3, deep: 3, door: { x: 32, z: 11 } },
]

/** The road everything hangs off: two tiles wide, west to east, over the bridge. */
const ROAD = [15, 16] as const

const lands = new Map<number, Land>()

export function landOf(seed: number): Land {
  let land = lands.get(seed)
  if (!land) {
    if (lands.size > 8) lands.clear()
    lands.set(seed, (land = grow(seed)))
  }
  return land
}

function grow(seed: number): Land {
  const dice: Dice = { rng: seed >>> 0 }
  const ground: Ground[] = new Array(WIDE * DEEP).fill('grass')
  const solid: boolean[] = new Array(WIDE * DEEP).fill(false)
  const land: Land = { seed, wide: WIDE, deep: DEEP, ground, solid, plots: PLOTS.map((plot) => ({ ...plot, door: { ...plot.door } })), blocks: [], counter: { x: 16, z: 13 }, spawn: { x: 7.5, z: 12.5 } }
  const set = (x: number, z: number, what: Ground) => {
    if (inside(land, x, z)) ground[at(land, x, z)] = what
  }
  const box = (x0: number, z0: number, x1: number, z1: number, what: Ground) => {
    for (let z = z0; z <= z1; z += 1) for (let x = x0; x <= x1; x += 1) set(x, z, what)
  }

  // The beach, with an edge that is not a ruler's.
  const tide = Array.from({ length: WIDE }, () => 0)
  let lean = 0
  for (let x = 0; x < WIDE; x += 1) {
    lean = Math.max(-1, Math.min(1, lean + upTo(dice, 3) - 1))
    tide[x] = lean > 0 ? 1 : 0
  }
  for (let x = 0; x < WIDE; x += 1) {
    for (let z = SHORE + tide[x]; z < DEEP; z += 1) set(x, z, z >= DEEP - 2 ? 'water' : 'sand')
  }

  // The river: two tiles wide, wandering a little, dead straight where the bridge is.
  let middle = 25 + upTo(dice, 3)
  for (let z = 0; z < DEEP; z += 1) {
    const calm = z >= ROAD[0] - 2 && z <= ROAD[1] + 2
    if (!calm && z % 3 === 0) middle = Math.max(24, Math.min(27, middle + upTo(dice, 3) - 1))
    const wide = z >= SHORE ? 3 : 2
    for (let x = middle; x < middle + wide; x += 1) set(x, z, 'water')
  }

  // The pond by the west house.
  const pond = { x: 5.5, z: 21.5 + upTo(dice, 2) }
  for (let z = 17; z < SHORE; z += 1) {
    for (let x = WOODS; x < 10; x += 1) {
      const [dx, dz] = [x + 0.5 - pond.x, (z + 0.5 - pond.z) * 1.25]
      if (dx * dx + dz * dz < 5.2) set(x, z, 'water')
    }
  }

  // Paths. The road first, then the square, then a way to every door.
  for (let x = WOODS + 1; x < WIDE - WOODS - 1; x += 1) for (const z of ROAD) set(x, z, ground[at(land, x, z)] === 'water' ? 'bridge' : 'path')
  box(13, 13, 21, 18, 'path')
  box(7, 11, 7, 14, 'path')
  box(32, 11, 32, 14, 'path')
  box(11, 23, 16, 23, 'path')
  box(16, 19, 16, 23, 'path')
  // Down to the sea from the square.
  box(18, 19, 18, SHORE, 'path')

  const block = (what: Block['what'], x: number, z: number, wide: number, deep: number, sort = 0) => {
    land.blocks.push({ what, x, z, wide, deep, sort })
    for (let dz = 0; dz < deep; dz += 1) for (let dx = 0; dx < wide; dx += 1) solid[at(land, x + dx, z + dz)] = true
  }
  for (const plot of land.plots) {
    for (let dz = 0; dz < plot.deep; dz += 1) for (let dx = 0; dx < plot.wide; dx += 1) solid[at(land, plot.x + dx, plot.z + dz)] = true
  }
  block('stall', 14, 10, 4, 3)
  block('well', 20, 11, 2, 2)
  block('mill', 34, 20, 2, 2)

  // The woods all round, and the sea.
  for (let z = 0; z < DEEP; z += 1) {
    for (let x = 0; x < WIDE; x += 1) {
      if (x < WOODS || x >= WIDE - WOODS || z < WOODS) solid[at(land, x, z)] = true
    }
  }

  // A few rocks, where they are in nobody's way.
  for (let tries = 0, rocks = 0; tries < 200 && rocks < 7; tries += 1) {
    const x = WOODS + 1 + upTo(dice, WIDE - WOODS * 2 - 2)
    const z = WOODS + 1 + upTo(dice, SHORE - WOODS - 2)
    if (!clear(land, x, z, 1)) continue
    block('rock', x, z, 1, 1, upTo(dice, 3))
    rocks += 1
  }
  // Used up on purpose: whoever plants the first garden starts from the same dice every time.
  roll(dice)
  return land
}

/** Grass with nothing on it, and nothing but grass for `room` tiles round it. */
export function clear(land: Land, x: number, z: number, room: number): boolean {
  for (let dz = -room; dz <= room; dz += 1) {
    for (let dx = -room; dx <= room; dx += 1) {
      if (!inside(land, x + dx, z + dz)) return false
      const here = at(land, x + dx, z + dz)
      if (land.ground[here] !== 'grass' || land.solid[here]) return false
    }
  }
  return true
}

/**
 * A room, as a land of its own.
 *
 * Every house is the same size inside, whatever it looks like from the road:
 * the outside is a model and the inside is a place, and nobody has ever
 * minded.
 */
export const ROOM_WIDE = 8
export const ROOM_DEEP = 6
/** The mat inside the door: two tiles in the middle of the south wall. */
export const MAT = { x0: 3, x1: 4, z: ROOM_DEEP - 1 } as const

export const ROOM: Land = {
  seed: 0,
  wide: ROOM_WIDE,
  deep: ROOM_DEEP,
  ground: new Array(ROOM_WIDE * ROOM_DEEP).fill('floor'),
  solid: new Array(ROOM_WIDE * ROOM_DEEP).fill(false),
  plots: [],
  blocks: [],
  counter: { x: 0, z: 0 },
  spawn: { x: 4, z: ROOM_DEEP - 0.7 },
}
