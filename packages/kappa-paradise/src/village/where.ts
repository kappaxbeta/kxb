import { furnishingOf, sortOf } from './catalogue'
import { at, inside, landOf, MAT, ROOM, type Land } from './land'
import type { PlaceId, Plant, Thing, Village } from './state'

/**
 * What is where.
 *
 * Every rule that asks "may I" asks it here, so that walking, planting and
 * putting a couch down cannot come to three different opinions about one tile.
 */
export const landFor = (village: Village, place: PlaceId = village.me.place): Land => (place === 'village' ? landOf(village.seed) : ROOM)

/** The way a quarter turn faces: 0 south, 1 east, 2 north, 3 west. */
export const FACING: readonly { x: number; z: number }[] = [{ x: 0, z: 1 }, { x: 1, z: 0 }, { x: 0, z: -1 }, { x: -1, z: 0 }]
export const quarterOf = (face: number): number => ((Math.round(face / (Math.PI / 2)) % 4) + 4) % 4

/**
 * The tiles a thing takes. It is put down by its front left corner as whoever
 * faces it sees it, and the rest of it goes to their right and away from them.
 */
export function tilesOf(thing: Pick<Thing, 'item' | 'x' | 'z' | 'turn'>): { x: number; z: number }[] {
  const kind = furnishingOf(sortOf(thing.item))
  const front = FACING[thing.turn & 3]
  const right = { x: front.z, z: -front.x }
  const tiles: { x: number; z: number }[] = []
  for (let back = 0; back < (kind?.deep ?? 1); back += 1) {
    for (let along = 0; along < (kind?.wide ?? 1); along += 1) tiles.push({ x: thing.x + right.x * along - front.x * back, z: thing.z + right.z * along - front.z * back })
  }
  return tiles
}

/** The middle of a thing, where it is drawn and where somebody sits on it. */
export function middleOf(thing: Pick<Thing, 'item' | 'x' | 'z' | 'turn'>): { x: number; z: number } {
  const tiles = tilesOf(thing)
  return { x: tiles.reduce((sum, tile) => sum + tile.x, 0) / tiles.length + 0.5, z: tiles.reduce((sum, tile) => sum + tile.z, 0) / tiles.length + 0.5 }
}

export const plantAt = (village: Village, place: PlaceId, x: number, z: number): Plant | undefined =>
  place === 'village' ? village.plants.find((plant) => plant.x === x && plant.z === z) : undefined

export const thingsAt = (village: Village, place: PlaceId, x: number, z: number): Thing[] =>
  village.things.filter((thing) => thing.place === place && tilesOf(thing).some((tile) => tile.x === x && tile.z === z))

/** The thing somebody would mean, pointing at this tile: the one standing on a rug before the rug. */
export function thingAt(village: Village, place: PlaceId, x: number, z: number): Thing | undefined {
  const here = thingsAt(village, place, x, z)
  return here.find((thing) => !furnishingOf(sortOf(thing.item))?.flat) ?? here[0]
}

const isTree = (plant: Plant) => plant.item.startsWith('tree:')

/** Can nobody walk here? */
export function solidAt(village: Village, place: PlaceId, x: number, z: number): boolean {
  const land = landFor(village, place)
  if (!inside(land, x, z)) return true
  const here = at(land, x, z)
  if (land.solid[here] || land.ground[here] === 'water') return true
  const plant = plantAt(village, place, x, z)
  if (plant && isTree(plant)) return true
  return thingsAt(village, place, x, z).some((thing) => !furnishingOf(sortOf(thing.item))?.flat)
}

/** Tiles that have to stay empty, or nobody gets in or out. */
export function keptClear(village: Village, place: PlaceId, x: number, z: number): boolean {
  if (place !== 'village') return z === MAT.z && x >= MAT.x0 && x <= MAT.x1
  return landOf(village.seed).plots.some((plot) => plot.door.x === x && plot.door.z === z)
}

/** May something be put here? Nothing on it, not even a rug, and not in a doorway. */
export function freeAt(village: Village, place: PlaceId, x: number, z: number): boolean {
  if (solidAt(village, place, x, z) || keptClear(village, place, x, z)) return false
  return !plantAt(village, place, x, z) && thingsAt(village, place, x, z).length === 0
}

export const groundAt = (village: Village, place: PlaceId, x: number, z: number) => {
  const land = landFor(village, place)
  return inside(land, x, z) ? land.ground[at(land, x, z)] : 'water'
}
