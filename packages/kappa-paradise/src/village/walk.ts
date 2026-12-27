import { stepClear } from './furnish'
import { landOf, MAT, ROOM } from './land'
import type { Cue, PlaceId, Village } from './state'
import { solidAt } from './where'

/**
 * Walking, and the two things walking does by itself: stopping at what is
 * solid, and going through doors.
 *
 * A door has no button. Walk at it and you are inside; walk onto the mat and
 * out of the bottom of the room and you are outside again. One thumb is all a
 * phone has, and it is already on the stick.
 */
export const BODY = 0.28
/** Tiles a second, flat out. */
export const PACE = 3.4

/** Would a body of this size at this point be inside something? */
export function hits(village: Village, place: PlaceId, x: number, z: number, size = BODY): boolean {
  for (let tz = Math.floor(z - size); tz <= Math.floor(z + size); tz += 1) {
    for (let tx = Math.floor(x - size); tx <= Math.floor(x + size); tx += 1) {
      if (!solidAt(village, place, tx, tz)) continue
      const [nx, nz] = [Math.max(tx, Math.min(x, tx + 1)), Math.max(tz, Math.min(z, tz + 1))]
      if ((x - nx) ** 2 + (z - nz) ** 2 < size * size) return true
    }
  }
  return false
}

const AROUND: readonly [number, number][] = [[0, 1], [1, 0], [-1, 0], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]

/**
 * The nearest place to this one where a body is not inside anything.
 *
 * Walking can never put anybody inside something, but the world can change
 * round them: a lantern set down on the next tile while their shoulder is over
 * it, a tree planted there, a couch put where a neighbour was standing. A body
 * left like that cannot take a step in any direction but away, which on a
 * phone reads as the game having frozen.
 */
export function freed(village: Village, place: PlaceId, from: { x: number; z: number }, size = BODY): { x: number; z: number } {
  if (!hits(village, place, from.x, from.z, size)) return from
  for (let far = 0.05; far < 3; far += 0.05) {
    for (const [dx, dz] of AROUND) {
      const [x, z] = [from.x + dx * far, from.z + dz * far]
      if (!hits(village, place, x, z, size)) return { x, z }
    }
  }
  return from
}

/** One step for anybody: along x, then along z, so a wall met at an angle is slid along. */
export function moved(village: Village, place: PlaceId, from: { x: number; z: number }, dx: number, dz: number): { x: number; z: number } {
  let { x, z } = from
  if (dx !== 0 && !hits(village, place, x + dx, z)) x += dx
  if (dz !== 0 && !hits(village, place, x, z + dz)) z += dz
  return { x, z }
}

/** The stick, for this long. `x` and `z` are how hard it is pushed, at most 1 together. */
export function walk(village: Village, x: number, z: number, seconds: number): Cue[] {
  const { me } = village
  const push = Math.hypot(x, z)
  if (push < 0.05 || me.pose !== 'up') return []
  me.face = Math.atan2(x, z)
  const far = Math.min(1, push) * PACE * seconds
  const door = through(village, x / push, z / push)
  if (door) return door
  const to = moved(village, me.place, me, (x / push) * far, (z / push) * far)
  me.x = to.x
  me.z = to.z
  return []
}

function through(village: Village, x: number, z: number): Cue[] | null {
  const { me } = village
  if (me.place === 'village') {
    if (z > -0.5) return null
    for (const plot of landOf(village.seed).plots) {
      // On the tile before the door, near its middle, and close to the wall.
      if (Math.floor(me.x) !== plot.door.x || Math.floor(me.z) !== plot.door.z) continue
      if (Math.abs(me.x - (plot.door.x + 0.5)) > 0.36 || me.z > plot.door.z + 0.42) continue
      return go(village, plot.id, ROOM.spawn.x, ROOM.spawn.z, Math.PI)
    }
    return null
  }
  if (z < 0.5 || me.z < ROOM.deep - 0.4 || me.x < MAT.x0 + 0.1 || me.x > MAT.x1 + 0.9) return null
  const plot = landOf(village.seed).plots.find((one) => one.id === me.place)
  return plot ? go(village, 'village', plot.door.x + 0.5, plot.door.z + 0.6, 0) : null
}

function go(village: Village, into: PlaceId, x: number, z: number, face: number): Cue[] {
  Object.assign(village.me, { place: into, x, z, face })
  stepClear(village)
  return [{ type: 'door', into }]
}
