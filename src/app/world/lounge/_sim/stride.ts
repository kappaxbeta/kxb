/**
 * Getting up to speed, and coming back down from it.
 *
 * The walk used to be whatever the stick said, this frame: standing still and
 * then seven blocks a second with nothing in between. That is what "stiff" is -
 * a body with no weight - and on a thumbstick it is worse than on a key,
 * because every tremor of the thumb arrives in the feet undamped.
 *
 * ---------------------------------------------------------------------------
 * A constant rate, not an easing curve
 * ---------------------------------------------------------------------------
 * The velocity moves toward what is wanted by at most `rate * dt`, along the
 * straight line between the two. Two things follow, and both are why it is not
 * `current += (target - current) * k`:
 *
 * - **It arrives.** An exponential never does, and a walk that is always a
 *   hair short of its pace is a gait sitting on a threshold.
 * - **It is the same at any frame rate.** A phone at 30 and a desktop at 144
 *   take the same time to get going.
 *
 * The XP runtime has the same step behind `player.acceleration`, where the
 * *level* decides. A lounge has no author to ask, so the numbers are here.
 */

/** A horizontal velocity, in blocks a second. */
export interface Stride {
  x: number
  z: number
}

/**
 * How quickly the feet catch the stick, in blocks a second, squared.
 *
 * A walk is up to speed in a tenth of a second and a sprint in just under two.
 * Long enough to take the corner off, short enough that nobody can call it lag:
 * the first frame already moves.
 */
export const STRIDE_UP = 70

/**
 * And how quickly letting go stops you.
 *
 * Quicker than starting, because overshooting a ledge is a worse surprise than
 * setting off gently. A walk stops inside a third of a block.
 */
export const STRIDE_DOWN = 90

/** The velocity after this frame. `want` of zero is a stop. */
export function stepStride(was: Stride, want: Stride, dt: number): Stride {
  const gapX = want.x - was.x
  const gapZ = want.z - was.z
  const gap = Math.hypot(gapX, gapZ)

  const rate = want.x === 0 && want.z === 0 ? STRIDE_DOWN : STRIDE_UP
  const most = rate * dt
  if (gap <= most) return { x: want.x, z: want.z }

  return { x: was.x + (gapX / gap) * most, z: was.z + (gapZ / gap) * most }
}
