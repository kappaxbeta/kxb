import type { TellyClip } from '@/app/world/_buddy/telly-model'
import { angleDelta, WALK_SPEED } from '@/app/world/_presence/presence-core'

/**
 * How a buddy keeps up with you.
 *
 * He keeps a spot a little to your right and a little behind - where somebody
 * walking with you stands, not where somebody following you does - and closes
 * on it at a speed that grows with how far off it he is. So a step is a step
 * and a sprint is a sprint, and the clip is read off how fast he actually
 * moved, the way every other body in the lounge picks its gait.
 *
 * No collision and no path-finding. He walks through a table rather than
 * getting stuck behind it, which in a companion reads as cheerful rather than
 * broken; and if you leave him a long way behind - a teleport, a door - he is
 * simply there when you arrive, because a companion jogging across the whole
 * map to catch up is the one thing that would look like a bug.
 *
 * Apart from the body so the phone's page can walk him the same way (`_phone`).
 */

/** Where he stands, relative to your feet and the way you face, in blocks. */
export interface Place {
  side: number
  behind: number
}
const BESIDE: Place = { side: 1.3, behind: 0.7 }

/** Close enough to the spot to stop walking. Below this he turns to face you. */
const SETTLED = 0.35

/** How quickly he closes the gap: speed per block of distance, and the cap. */
const PULL = 2.6
const TOP_SPEED = 9

/** Further than this and he arrives rather than travels. */
const TOO_FAR = 18

/** Above this speed the walk becomes a run. */
const RUN_FROM = 4.5

/** How fast he turns, and how fast his feet find a new floor height. */
const TURN_RATE = 8
const FLOOR_RATE = 10

export interface Standing {
  x: number
  y: number
  z: number
  yaw: number
}

/** One frame. `was` is null before the first, which places him without walking him in. */
export function follow(
  was: Standing | null,
  player: { x: number; z: number },
  feet: number,
  facing: { x: number; z: number },
  delta: number,
  place: Place = BESIDE,
): { here: Standing; speed: number } {
  const step = Math.min(delta, 0.1)

  // The spot: right of you and a little behind, by the way you face.
  const length = Math.hypot(facing.x, facing.z) || 1
  const fx = facing.x / length
  const fz = facing.z / length
  const spot = {
    x: player.x - fz * place.side - fx * place.behind,
    y: feet,
    z: player.z + fx * place.side - fz * place.behind,
  }

  const lost = was !== null && Math.hypot(spot.x - was.x, spot.z - was.z) > TOO_FAR
  const here: Standing = was && !lost ? { ...was } : { ...spot, yaw: was?.yaw ?? 0 }

  const dx = spot.x - here.x
  const dz = spot.z - here.z
  const distance = Math.hypot(dx, dz)
  let speed = 0
  if (distance > SETTLED) {
    speed = Math.min(TOP_SPEED, distance * PULL)
    const move = Math.min(distance, speed * step)
    here.x += (dx / distance) * move
    here.z += (dz / distance) * move
  }
  here.y += (feet - here.y) * Math.min(1, FLOOR_RATE * step)

  // Face where he is going while he goes; face you once he is there.
  const wanted = speed > 0 ? Math.atan2(dx, dz) : Math.atan2(player.x - here.x, player.z - here.z)
  here.yaw += angleDelta(here.yaw, wanted) * Math.min(1, TURN_RATE * step)

  return { here, speed }
}

export function clipFor(speed: number, dancing: boolean): TellyClip {
  return speed > RUN_FROM ? 'run' : speed > WALK_SPEED ? 'walk' : dancing ? 'dance' : 'idle'
}
