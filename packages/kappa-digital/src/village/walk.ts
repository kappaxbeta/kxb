import { clubStep, KIOSK } from './club'
import { doorstep, HOUSE, HOUSES, houseOf, placeOf } from './land'
import { roomOf } from './home'
import type { Solid } from './solids'
import type { Place, Village } from './state'
import { floorAt } from './world'

/** Legs. A body is a point with feet, a height and a girth; what it bumps into is ./world. */
export interface Body {
  x: number
  y: number
  z: number
  /** Which way it looks: 0 is south, towards the camera. */
  face: number
  /** Up is positive. Zero on the ground. */
  rise: number
  aloft: boolean
  /** The second jump has been used, and comes back with the ground. */
  spent?: boolean
}
export const PACE = 3.6
export const STEP = 0.45
export const TALL = 1.25
export const JUMP = 6.6
/** The second one, from thin air. A little less, or nobody would build stairs. */
export const AGAIN = 5.8
const GIRTH = 0.27
const FALL = 17
const ROUND = Array.from({ length: 8 }, (_, index) => [Math.sin((index * Math.PI) / 4) * GIRTH, Math.cos((index * Math.PI) / 4) * GIRTH] as const)

function hits(solids: readonly Solid[], x: number, z: number, from: number, to: number): boolean {
  for (const solid of solids) {
    if (Math.abs(x - solid.x) > solid.reach || Math.abs(z - solid.z) > solid.reach) continue
    for (const [low, high] of solid.spans(x, z)) if (high > from && low < to) return true
  }
  return false
}

/** Whether a body does not fit here. Sea is only in the way of somebody walking: a jump may cross it. */
function stuck(village: Village, place: Place, solids: readonly Solid[], x: number, z: number, y: number, aloft: boolean): boolean {
  if (place !== 'out') {
    const room = roomOf(village, place)
    if (Math.abs(x) > room.w - 0.2 || Math.abs(z) > room.d - 0.1) return true
  }
  if (!aloft && floorAt(village, place, solids, x, z, y + STEP) === null) return true
  return ROUND.some(([dx, dz]) => hits(solids, x + dx, z + dz, y + STEP, y + TALL))
}

/** What came of a moment: 'again' is a second jump off nothing, 'splash' ended in the sea. */
export type Step = 'splash' | 'land' | 'jump' | 'again' | null
/** One moment of walking. */
export function walk(village: Village, place: Place, solids: readonly Solid[], body: Body, goX: number, goZ: number, dt: number, jump = false): Step {
  let news: Step = null
  const [nextX, nextZ] = [body.x + goX * dt, body.z + goZ * dt]
  // Whoever is somehow inside something may always walk out of it.
  const free = stuck(village, place, solids, body.x, body.z, body.y, body.aloft)
  if (free || !stuck(village, place, solids, nextX, body.z, body.y, body.aloft)) body.x = nextX
  if (free || !stuck(village, place, solids, body.x, nextZ, body.y, body.aloft)) body.z = nextZ
  if (goX || goZ) body.face = Math.atan2(goX, goZ)

  if (!body.aloft) body.spent = false
  if (jump && !body.spent) {
    news = body.aloft ? 'again' : 'jump'
    body.spent = body.aloft
    body.rise = body.aloft ? AGAIN : JUMP
    body.aloft = true
  }
  const floor = floorAt(village, place, solids, body.x, body.z, body.y + STEP)
  if (!body.aloft) {
    if (floor === null || floor < body.y - STEP) body.aloft = true
    else body.y = floor
  }
  if (body.aloft) {
    body.rise -= FALL * dt
    const next = body.y + body.rise * dt
    if (body.rise > 0 && hits(solids, body.x, body.z, body.y + TALL, next + TALL)) body.rise = 0
    else body.y = next
    if (body.rise <= 0 && floor !== null && body.y <= floor) {
      Object.assign(body, { y: floor, rise: 0, aloft: false })
      news = 'land'
    } else if (body.y < -1.2) news = 'splash'
  }
  return news
}

/** Where the door leads that somebody has just walked into, or the mat they walk out over. */
export function doorway(village: Village, place: Place, body: Body, goZ: number): Place | null {
  if (body.aloft || body.y > 0.3) return null
  if (place !== 'out') return goZ > 0 && Math.abs(body.x) < 0.9 && body.z > roomOf(village, place).mat ? 'out' : null
  if (goZ >= 0) return null
  if (Math.abs(body.x - KIOSK.x) < KIOSK.door / 2 && Math.abs(body.z - KIOSK.z - KIOSK.d / 2) < 0.5) return 'club'
  const house = HOUSES.find((one) => Math.abs(body.x - one.x) < HOUSE.door / 2 && Math.abs(body.z - (one.z + HOUSE.d / 2)) < 0.5)
  return house ? placeOf(house, village.me.kind) : null
}

/** The spot outside, in front of the way into somewhere. */
export function stepOf(village: Village, place: Place): { x: number; z: number } {
  return place === 'club' ? { ...clubStep } : doorstep(houseOf(place, village.me.kind) ?? HOUSES[0])
}
/** Where somebody stands who has just come through a door. */
export function arrive(village: Village, from: Place, to: Place): Pick<Body, 'x' | 'y' | 'z' | 'face'> {
  return to === 'out' ? { ...stepOf(village, from), y: 0, face: 0 } : { x: 0, y: 0, z: roomOf(village, to).mat - 0.9, face: Math.PI }
}
