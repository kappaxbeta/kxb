import { give, have } from './items'
import type { Solid } from './solids'
import { MOST, type Item, type Place, type Thing, type Village } from './state'
import { footprint, THINGS } from './things'
import { bare, clear, floorAt, tilesOf } from './world'

/** How much higher than the feet something can be put down. */
const ARM = 0.7

/** Where a thing lands when it is put down in front of somebody: on whole tiles, its near side at their toes. */
export function aim(kind: string, turn: number, at: { x: number; z: number; face: number }): { x: number; z: number } {
  const [w, d] = footprint(THINGS[kind], turn)
  const [sx, sz] = [Math.sin(at.face), Math.cos(at.face)]
  const reach = 0.65 + (Math.abs(sx) * w + Math.abs(sz) * d) / 2
  const snap = (value: number, size: number) => (size % 2 === 1 ? Math.round(value) : Math.floor(value) + 0.5)
  return { x: snap(at.x + sx * reach, w), z: snap(at.z + sz * reach, d) }
}

/** The height it would stand at, or nothing when it does not fit. */
export function fits(village: Village, place: Place, solids: readonly Solid[], kind: string, turn: number, x: number, z: number, y: number): number | null {
  if (place !== 'out' && place !== 'home') return null
  const flat = THINGS[kind].h === 0
  let level: number | null = null
  for (const [i, j] of tilesOf({ kind, x, z, turn })) {
    if (!clear(village, place, i, j, flat)) return null
    const floor = floorAt(village, place, solids, i, j, y + ARM)
    if (floor === null || (level !== null && Math.abs(level - floor) > 0.02)) return null
    // Inside a room the bare floor has edges, and a platform must not carry a bed through the wall.
    if (place === 'home' && bare(village, place, i, j) === null) return null
    level = floor
  }
  return level
}

export function put(village: Village, place: Place, solids: readonly Solid[], kind: string, turn: number, x: number, z: number, y: number): Thing | null {
  const item: Item = `thing:${kind}`
  if (have(village, item) < 1 || village.things.length >= MOST.things) return null
  const level = fits(village, place, solids, kind, turn, x, z, y)
  if (level === null) return null
  give(village, item, -1)
  const thing: Thing = { id: village.next++, kind, place, x, y: level, z, turn }
  village.things.push(thing)
  return thing
}
export function lift(village: Village, thing: Thing): boolean {
  if (!village.things.includes(thing)) return false
  village.things = village.things.filter((one) => one !== thing)
  give(village, `thing:${thing.kind}`)
  return true
}

/** The thing on a tile: what stands on a rug before the rug. */
export function thingAt(things: readonly Thing[], x: number, z: number, y: number): Thing | undefined {
  const here = things.filter((one) => Math.abs(one.y - y) < 1.2 && tilesOf(one).some(([i, j]) => i === x && j === z))
  return here.find((one) => THINGS[one.kind].h > 0) ?? here[0]
}
