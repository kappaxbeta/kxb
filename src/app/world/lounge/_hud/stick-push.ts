/**
 * How hard a thumb is pushing, from where it is.
 *
 * `x` and `y` are the thumb's offset from the ring's centre in ring radii,
 * screen axes. What comes back points the same way with a length of 0 to 1.
 *
 * The length is measured once, clamped, and used for everything. It used to be
 * clamped for the direction and then divided by *unclamped*, so a thumb that
 * slid past the rim was pushed back down again: a third past it was a quarter
 * off the speed, and twice as far out was half of it. The harder somebody
 * pushed, the slower they went.
 */

/**
 * How much of the stick's travel is ignored.
 *
 * A thumb resting on the glass is never exactly centred, and without this the
 * player drifts slowly in whatever direction they happened to put it down. The
 * remaining travel is then rescaled to a full 0..1, so the dead zone costs no
 * top speed - it moves where the ramp starts, not where it ends.
 */
export const DEAD_ZONE = 0.14

export function stickPush(x: number, y: number): { x: number; y: number } {
  const reach = Math.hypot(x, y)
  if (reach < DEAD_ZONE) return { x: 0, y: 0 }

  // Clamped to the circle, so a diagonal is not faster than an axis, and
  // rescaled, or the first responsive input is already at 14% - a jolt.
  const hard = (Math.min(reach, 1) - DEAD_ZONE) / (1 - DEAD_ZONE)
  return { x: (x / reach) * hard, y: (y / reach) * hard }
}
