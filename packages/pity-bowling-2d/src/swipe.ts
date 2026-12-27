import { MAX_ANGLE, MAX_SPEED, MIN_SPEED, type Throw } from './game'

/**
 * A flick, read as a throw.
 *
 * Three things come out of one stroke, all from its *end*, because the end is
 * where the hand lets go:
 *
 * - speed, from how fast the finger was moving in the last ninety
 *   milliseconds;
 * - angle, from the direction of that same stretch, damped by half - a real
 *   delivery is a degree or two off straight, and an undamped thumb is ten;
 * - spin, from how much the stroke *curved*: the direction it ended in minus
 *   the direction it started in. Curl your swipe to the right and the ball
 *   hooks right. It is the only gesture here that has to be learned, and it
 *   is learned in about three balls.
 *
 * The samples arrive already in lane widths (see `toLane` in ./view), so a
 * flick is measured against the lane and not the glass: the same stroke
 * throws the same ball on a phone held upright and on a monitor where the
 * lane lies on its side.
 */

export interface Sample {
  /** Across the lane. */
  x: number
  /** Toward the pins. */
  y: number
  /** Milliseconds. */
  t: number
}

const WINDOW = 90
/** Slower than this toward the pins, it was a reposition, not a throw. */
const MIN_FLICK = 2
/** How far toward the pins a stroke goes before it counts as the throw starting. */
const STARTED = 0.1

function dir(a: Sample, b: Sample) {
  return Math.atan2(b.x - a.x, b.y - a.y)
}

export function swipeToThrow(samples: readonly Sample[], x: number): Throw | null {
  if (samples.length < 3) return null
  const last = samples[samples.length - 1]
  let from = samples.length - 2
  while (from > 0 && last.t - samples[from].t < WINDOW) from--
  const first = samples[from]
  const dt = Math.max(last.t - first.t, 8) / 1000
  const vx = (last.x - first.x) / dt
  const vy = (last.y - first.y) / dt
  if (vy < MIN_FLICK) return null

  // Where the stroke started toward the pins: before that it was the ball being moved.
  const origin = samples[0]
  let up = 0
  while (up < samples.length - 1 && samples[up].y - origin.y < STARTED) up++
  const mid = samples[Math.min(samples.length - 1, Math.floor((up + samples.length - 1) / 2))]
  const start = up < samples.length - 1 && mid !== samples[up] ? dir(samples[up], mid) : dir(first, last)
  const end = dir(first, last)

  const speed = MIN_SPEED - 0.1 + Math.hypot(vx, vy) * 0.24
  return {
    x,
    angle: Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, Math.atan2(vx, vy) * 0.5)),
    speed: Math.min(MAX_SPEED, speed),
    spin: Math.max(-1, Math.min(1, (end - start) * 1.8)),
  }
}
