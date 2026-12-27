/**
 * Going up a block without being teleported up it.
 *
 * `physics.step` climbs a kerb in one frame, which is right: for a frame in
 * between, the body would be inside the block it is climbing. But it is also
 * what was *drawn* - the camera and the body jumped a whole block between two
 * pictures, and a staircase was a rattle.
 *
 * So the truth stays a step and the drawing catches up with it. What is kept is
 * the gap between the two: how far below the real height everything is drawn.
 * A step adds its own rise to the gap, and the gap bleeds away.
 *
 * ---------------------------------------------------------------------------
 * Why a gap rather than a height of its own
 * ---------------------------------------------------------------------------
 * A second height chasing the first lags behind *everything* - the top of a
 * jump, a lift, a respawn across the map - and then needs telling which of
 * those to ignore. A gap is only ever opened by the one thing it is for.
 *
 * Nothing reads this but the camera rig and the body drawn under it. Collision,
 * the presence packet and the dash all use the real position.
 */

import { STEP_HEIGHT } from '@/app/world/lounge/_sim/physics'

/** How quickly the gap closes, in seconds. Two thirds gone in one of these. */
const SETTLE = 0.06

/** Below this the gap is nothing anybody can see, and is dropped. */
const CLOSED = 0.001

export interface Climb {
  /** Feet on something before the frame, and after it. */
  wasGrounded: boolean
  grounded: boolean
  /** A lift is carrying the body: it is already smooth, and lagging it is not. */
  riding: boolean
  /** How much higher the body is than it was. */
  rise: number
}

/** The gap after this frame: how far below the truth to draw the player. */
export function stepLag(gap: number, climb: Climb, dt: number): number {
  const stepped =
    climb.wasGrounded &&
    climb.grounded &&
    !climb.riding &&
    climb.rise > CLOSED &&
    climb.rise <= STEP_HEIGHT

  // Capped at one step, so a flight of stairs taken at a sprint cannot leave
  // the camera a storey behind the feet.
  const opened = stepped ? Math.min(STEP_HEIGHT, gap + climb.rise) : gap
  const left = opened * Math.exp(-dt / SETTLE)

  return left < CLOSED ? 0 : left
}
