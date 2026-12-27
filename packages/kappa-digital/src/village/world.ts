import { CLUB_THINGS, clubSolids, clubStep, KIOSK } from './club'
import { BOARD, roomOf, stageOf } from './home'
import { doorstep, groundAt, HOUSE, HOUSES, VENDOR } from './land'
import { PLANTS } from './plants'
import { MAILBOX } from './post'
import { HONOUR, ROOMS } from './rooms'
import { boxSolid, shapeSolid, type Solid } from './solids'
import type { Place, Thing, Village, Who } from './state'
import { footprint, THINGS } from './things'
import { ROBOT } from './treats'

/** Everything that stands in a place, as solids and as occupied tiles. */

/** What stands in a place: the player's own things, or a neighbour's. */
export function thingsIn(village: Village, place: Place): readonly Thing[] {
  if (place === 'out' || place === 'home') return village.things.filter((one) => one.place === place)
  if (place === 'club') return CLUB_THINGS
  const who = place.slice(3) as Who
  const kind = village.shelf[who]
  return kind ? [...ROOMS[who], { id: -99, kind, place, ...HONOUR, y: 0, turn: 0 }] : ROOMS[who]
}

export function thingSolid(thing: Thing): Solid | null {
  const kind = THINGS[thing.kind]
  if (kind.h === 0) return null
  const [w, d] = footprint(kind, thing.turn)
  // A lamp is thinner than its tile. The gap is what lets somebody squeeze past.
  const slim = kind.w * kind.d === 1 ? 0.3 : 0.12
  return boxSolid(thing.x, thing.z, w - slim, d - slim, thing.y, thing.y + kind.h)
}

export function solidsIn(village: Village, place: Place): Solid[] {
  const solids = thingsIn(village, place).flatMap((one) => thingSolid(one) ?? [])
  for (const shape of village.shapes) if (shape.place === place) solids.push(shapeSolid(shape))
  if (place === 'club') return [...solids, ...clubSolids()]
  if (place !== 'out') return solids
  for (const house of HOUSES) {
    // Every front is in the same line, however deep the house behind it is.
    const { w, d, h } = house.slot === 'home' ? stageOf(village).lot : HOUSE
    solids.push(boxSolid(house.x, house.z + (HOUSE.d - d) / 2, w, d, 0, h))
  }
  solids.push(boxSolid(BOARD.x, BOARD.z, 1.2, 0.3, 0, 1.6))
  solids.push(boxSolid(VENDOR.x, VENDOR.z, VENDOR.w, VENDOR.d, 0, VENDOR.h))
  solids.push(boxSolid(KIOSK.x, KIOSK.z, KIOSK.w, KIOSK.d, 0, KIOSK.h))
  solids.push(boxSolid(ROBOT.x, ROBOT.z, 0.7, 0.5, 0, 1.6))
  solids.push(boxSolid(MAILBOX.x, MAILBOX.z, 0.5, 0.5, 0, 1.2))
  for (const plant of village.plants) if (PLANTS[plant.kind].tree) solids.push(boxSolid(plant.x, plant.z, 0.45, 0.45, 0, 2))
  return solids
}

/** The bare ground: zero, or nothing at all where there is only sea, pool or wall. */
export function bare(village: Village, place: Place, x: number, z: number): number | null {
  if (place !== 'out') {
    const room = roomOf(village, place)
    return Math.abs(x) <= room.w && Math.abs(z) <= room.d ? 0 : null
  }
  const ground = groundAt(village.seed, x, z)
  return ground === 'sea' || ground === 'pool' ? null : 0
}

/** The highest thing under this height, or nothing. */
export function floorAt(village: Village, place: Place, solids: readonly Solid[], x: number, z: number, under: number): number | null {
  let floor = bare(village, place, x, z)
  for (const solid of solids) {
    if (Math.abs(x - solid.x) > solid.reach || Math.abs(z - solid.z) > solid.reach) continue
    for (const [, top] of solid.spans(x, z)) if (top <= under && (floor === null || top > floor)) floor = top
  }
  return floor
}

export function tilesOf(thing: Pick<Thing, 'kind' | 'x' | 'z' | 'turn'>): [number, number][] {
  const [w, d] = footprint(THINGS[thing.kind], thing.turn)
  const tiles: [number, number][] = []
  for (let i = 0; i < w; i += 1) for (let j = 0; j < d; j += 1) tiles.push([Math.round(thing.x - (w - 1) / 2 + i), Math.round(thing.z - (d - 1) / 2 + j)])
  return tiles
}

/** Whether nothing grows, stands or lies on a tile. A flat thing only minds other flat things. */
export function clear(village: Village, place: Place, x: number, z: number, flat = false): boolean {
  if (place === 'out') {
    if (village.plants.some((one) => one.x === x && one.z === z)) return false
    for (const house of HOUSES) {
      if (Math.abs(x - house.x) <= HOUSE.w / 2 && Math.abs(z - house.z) <= HOUSE.d / 2) return false
      const step = doorstep(house)
      // Nobody gets to build themselves in.
      if (!flat && Math.abs(x - step.x) < 1 && Math.abs(z - step.z) < 1) return false
    }
    if (Math.abs(x - KIOSK.x) <= 1.5 && z >= KIOSK.z - 1 && z <= clubStep.z + 0.5) return false
    if (Math.abs(x - ROBOT.x) < 1.6 && z > ROBOT.z - 1 && z < ROBOT.z + 4) return false
    if (Math.abs(x - BOARD.x) <= 1 && Math.abs(z - BOARD.z - 0.5) < 1) return false
    if (x === MAILBOX.x && Math.abs(z - MAILBOX.z - 0.5) < 1) return false
    if (Math.abs(x - VENDOR.x) <= VENDOR.w / 2 && Math.abs(z - VENDOR.z) <= VENDOR.d / 2 + 1) return false
  } else if (!flat && Math.abs(x) < 1 && z >= roomOf(village, place).mat - 1) return false
  return !thingsIn(village, place).some((one) => (THINGS[one.kind].h === 0) === flat && tilesOf(one).some(([i, j]) => i === x && j === z))
}
