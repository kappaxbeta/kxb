/**
 * The height a stair gave the body and the picture has not caught up with yet.
 *
 * The controller climbs a step in one frame - a whole cell, all at once, which
 * is what makes stairs walkable at all. The camera has always eased after it.
 * The body did not: it was drawn where the controller stood, so on every stair
 * it leapt most of a cell up the picture and then slid back down as the camera
 * arrived. Measured on `ladder-run`: 0.76 of a cell in one frame, three times
 * on the first staircase, reported as the player shaking.
 *
 * So the body is drawn this much lower than it stands, and the number decays at
 * the camera's own rate. Both ease up the same curve, so the body holds still in
 * the frame while the world goes down past it - which is what a climb looks
 * like.
 *
 * Only the picture. Triggers, the race clock, blockers and the wire all go on
 * reading where the body really is.
 */

/** How long the picture takes to catch up, in seconds. The camera's too. */
export const CLIMB_SETTLE = 0.06

/** Closer than this is there, or it approaches forever and never settles. */
const CLOSE = 0.001

/**
 * What is left to climb after this frame.
 *
 * The stair is added *before* the decay, because the camera takes its first bite
 * out of the gap on the frame it opens. The other order leaves the two a frame
 * apart, and a frame of a whole cell is the fault this file is about.
 *
 * Exponential in time rather than a share per frame, so a climb takes as long at
 * 144 frames a second as at 30.
 */
export function climbLeft(left: number, climbed: number, delta: number): number {
  const next = (left + climbed) * Math.exp(-delta / CLIMB_SETTLE)
  return next < CLOSE ? 0 : next
}
