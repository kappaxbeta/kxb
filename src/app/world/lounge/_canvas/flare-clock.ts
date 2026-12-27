/**
 * A flare's own little clock, wound out here for the reason `wind` is: it is
 * made by a hook and written every frame, and those two facts may not meet
 * inside a component body.
 */
export interface Clock {
  t: number
  over: boolean
}

/** Advance it, and say how far through its life the flare now is. */
export function tick(clock: Clock, delta: number, life: number): number {
  clock.t += delta
  return clock.t / life
}

/** True exactly once, on the frame the flare runs out. */
export function ended(clock: Clock): boolean {
  if (clock.over) return false
  clock.over = true
  return true
}

/** Which way round Y a horizontal direction points, with +Z as zero. */
export function yawOf(towards: { x: number; z: number }): number {
  return Math.atan2(towards.x, towards.z)
}

/**
 * In fast, out slow, and never a jump: the shape of every flash in this app.
 *
 * Written as a curve over the whole life rather than as a fade-in plus a
 * fade-out, because two clamped ramps meeting in the middle is exactly where a
 * seam appears.
 */
export function envelope(through: number): number {
  if (through <= 0 || through >= 1) return 0
  const rise = Math.min(1, through / 0.12)
  const fall = Math.pow(1 - through, 2)
  return rise * fall
}
