/**
 * Which way your own legs are going, from how far the body just moved.
 *
 * The run used to start at sixteen blocks a second and a sprint is thirteen, so
 * the honest answer was "walking" at any speed a player can reach - and the
 * frames that did say "run" were timing noise, a long frame's distance divided
 * by a short frame's time. A hundred and forty swaps in twenty seconds of
 * steady sprinting, each one a cross-fade: the legs shivered.
 *
 * The thresholds are the ones everybody else is drawn with now, so you look to
 * yourself the way you look to them.
 */

import { RUN_SPEED, WALK_SPEED } from '@/app/world/_presence/presence-core'
import type { Gait } from '@/domain/lounge/avatars'

/**
 * How far below the line a run lasts once it has started.
 *
 * Turbo on a half-pushed stick can be any speed at all, the line included, and
 * a speed sitting on a line picks a side sixty times a second.
 */
const KEEP = 1.5

/**
 * The gait for a horizontal distance covered in this much time.
 *
 * Horizontal, because a step up is a block in a single frame - sixty blocks a
 * second, and a flash of the run clip on every kerb - and because a lift is not
 * something you are walking up.
 *
 * `seconds` has to be the time the *controller* moved for, which is the clamped
 * frame and not the real one. Dividing by the real one reads a sprint as a walk
 * on any phone slow enough to hit the clamp.
 */
export function gaitOver(distance: number, seconds: number, was: Gait | null): Gait | null {
  const speed = distance / Math.max(seconds, 1e-4)
  return speed > (was === 'run' ? RUN_SPEED - KEEP : RUN_SPEED) ? 'run' : speed > WALK_SPEED ? 'walk' : null
}
