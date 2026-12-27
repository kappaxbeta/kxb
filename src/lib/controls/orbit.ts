import { wrapAngle } from '@/lib/controls/steer'

/**
 * The phone app's controls: the camera goes round you, and you go where you push.
 *
 * Transcribed from the app's own world page (kxbxo, `src/sketch/world-page.ts`),
 * which people preferred to what a browser did. The whole difference is in what
 * the body does. Everywhere else in the lounge the body is bolted to the
 * camera: it faces away from the lens, so sideways is a sidestep and back is a
 * moonwalk. Here the two are separate. A drag walks the camera round the body
 * without turning it, and a push turns the body to face where its feet are
 * going - so pushing back is somebody running towards you, face first.
 *
 * Angles are *facings*, as `headingRef` and the presence packet have them:
 * `atan2(x, z)`, zero along +z. `yaw` is the camera's, in three's convention.
 */

/** How quickly the body comes round, per second. The app's own number. */
const TURN_EASE = 12

/**
 * How far the camera turns per pixel dragged, sideways.
 *
 * Half as fast again as the other modes. A drag here is a look *around*
 * something rather than an aim, and the app's thumb is used to a short one.
 */
export const ORBIT_DRAG = 0.006

/** The tilt an arrival settles at: over the shoulder, looking slightly down. */
export const ORBIT_TILT = -0.3

/**
 * The highest the *boom* may tilt up, which is not quite level.
 *
 * The camera hangs behind the look, so looking up swings it down through the
 * floor. The app stops the look itself here; a browser cannot, because its
 * crosshair is how you build above your own head. So the look carries on up and
 * only the place the camera stands is held.
 */
export const ORBIT_FLOOR = -0.05

/**
 * Which way the body faces after this frame.
 *
 * Eased rather than set, so a reversed stick is a turn and not a teleport, and
 * the short way round, or a west-to-south turn spins past the lens. Standing
 * still changes nothing: a drag is a look at yourself, not a turn.
 */
export function orbitFacing(
  facing: number,
  yaw: number,
  forward: number,
  strafe: number,
  dt: number,
): number {
  if (forward === 0 && strafe === 0) return facing

  const x = -Math.sin(yaw) * forward + Math.cos(yaw) * strafe
  const z = -Math.cos(yaw) * forward - Math.sin(yaw) * strafe
  const spin = wrapAngle(Math.atan2(x, z) - facing)

  return wrapAngle(facing + spin * Math.min(1, dt * TURN_EASE))
}
