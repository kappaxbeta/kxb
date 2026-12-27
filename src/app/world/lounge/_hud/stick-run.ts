/**
 * Whether a thumb on the stick is running.
 *
 * The rim is full walking pace, and reaching past it is a run. Both at exactly
 * the rim was the bug: a thumb pushed all the way *rests* there, so every
 * tremor crossed the line and the player flipped between seven blocks a second
 * and thirteen. Reported as the movement jiggling, on phones only - a keyboard
 * has no rim to rest on.
 *
 * So there is a gap, and it is a latch: a run takes a clear reach past the ring
 * and lasts until the thumb is clearly back inside it. The XP stick has the same
 * pair for the same reason - see `SPRINT_REACH` in the XP runtime's input.
 */

/** How far out, in ring radii, a run starts. */
export const RUN_REACH = 1.15

/** And how far back in before it stops. */
export const RUN_KEEP = 0.95

export function runsAt(reach: number, running: boolean): boolean {
  return reach >= (running ? RUN_KEEP : RUN_REACH)
}
