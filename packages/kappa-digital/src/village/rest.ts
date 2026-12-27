import type { Place, Thing, Village } from './state'
import { THINGS } from './things'
import { thingsIn } from './world'

/** Sitting and lying: on the ground anywhere, and better on something made for it. */
export type Pose = 'sit' | 'lie'
export interface Rest {
  pose: Pose
  x: number
  y: number
  z: number
  face: number
  /** The thing being rested on, and which of its places. Absent on the ground. */
  on?: { id: number; spot: number }
}

export function seatsOf(thing: Thing): Rest[] {
  const { seat } = THINGS[thing.kind]
  if (!seat) return []
  const face = (thing.turn * Math.PI) / 2
  const [cos, sin] = [Math.cos(face), Math.sin(face)]
  return seat.spots.map((spot, index) => ({
    pose: seat.pose, x: thing.x + spot.x * cos + spot.z * sin, y: thing.y + seat.y, z: thing.z - spot.x * sin + spot.z * cos, face, on: { id: thing.id, spot: index },
  }))
}

/** The nearest free place to rest on this thing. */
export function restOn(thing: Thing, from: { x: number; z: number }, taken: readonly Rest[]): Rest | undefined {
  return seatsOf(thing)
    .filter((seat) => !taken.some((one) => one.on?.id === seat.on!.id && one.on.spot === seat.on!.spot))
    .sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0]
}
export const restHere = (pose: Pose, at: { x: number; y: number; z: number; face: number }): Rest => ({ pose, x: at.x, y: at.y, z: at.z, face: at.face })

export const allSeats = (village: Village, place: Place): Rest[] => thingsIn(village, place).flatMap(seatsOf)
