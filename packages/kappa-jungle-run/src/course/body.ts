/**
 * What Kappa's legs and wings can do, in metres and seconds.
 *
 * In the course's folder and not the run's, because both need it: the run
 * moves him by these numbers, and the course measures every gap with them.
 * That is what makes "generated" and "can be crossed" the same promise.
 */
export const GRAVITY = 32
export const JUMP = 12
/** The second jump, the one with wings. */
export const FLAP = 10.5
export const BOUNCE = 19
/** Sideways, at most. */
export const SIDE = 9
/** Gliding: this fast down, for this long per flight. */
export const GLIDE_FALL = 2.2
export const GLIDE_TIME = 1.1
/** A foot this far under the edge still makes it: he pulls himself up. */
export const GRAB = 0.95
export const TALL = 1.65
export const DUCKED = 0.8

/** How fast he runs this far out. Quick to become exciting, slow to become silly. */
export const speedAt = (s: number) => 9 + 8.5 * (1 - Math.exp(-Math.max(0, s) / 1000))

/** Seconds until a jump comes down again on something `up` metres higher (or lower). */
export function airtime(up: number, push = JUMP): number {
  const inside = push * push - 2 * GRAVITY * up
  return inside <= 0 ? 0 : (push + Math.sqrt(inside)) / GRAVITY
}
