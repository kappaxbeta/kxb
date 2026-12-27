import type { Point } from './table'

/**
 * The two pieces of geometry every collision on the table is made of: the
 * nearest point on a line segment, and a bounce off a surface that may itself
 * be moving.
 *
 * A flipper is the reason the surface can move. Everything else passes zero
 * for its speed, and a flipper passes the speed of the bit of rubber the ball
 * touched - which is the whole of how a flip throws a ball: the bounce is
 * computed relative to the flipper, so a flipper swinging at the ball at
 * fifty units a second hands that speed over without any special case.
 */

export type Ball = { x: number; y: number; vx: number; vy: number }

/** The point on a → b nearest to (x, y), and how far along a → b it is (0..1). */
export function nearest(a: Point, b: Point, x: number, y: number): { x: number; y: number; t: number } {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = dx * dx + dy * dy
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / length))
  return { x: a.x + dx * t, y: a.y + dy * t, t }
}

/**
 * Push the ball out of a surface along `n` by `depth`, and bounce it.
 *
 * `e` is restitution, `grip` how much of the sliding speed the contact eats.
 * Below a small approach speed the bounce is killed outright, so a ball
 * resting on a flipper rests there instead of chattering - the cradle is a
 * shot, and it needs a ball that stays still.
 *
 * Returns the speed the ball was approaching at, which is what a sound or a
 * score wants to know: how hard was that.
 */
export function bounce(
  ball: Ball,
  nx: number,
  ny: number,
  depth: number,
  e: number,
  grip = 0.04,
  sx = 0,
  sy = 0,
): number {
  ball.x += nx * depth
  ball.y += ny * depth
  let rx = ball.vx - sx
  let ry = ball.vy - sy
  const approach = rx * nx + ry * ny
  if (approach >= 0) return 0
  const restitution = -approach < 0.7 ? 0 : e
  rx -= (1 + restitution) * approach * nx
  ry -= (1 + restitution) * approach * ny
  const tangent = rx * -ny + ry * nx
  rx -= grip * tangent * -ny
  ry -= grip * tangent * nx
  ball.vx = rx + sx
  ball.vy = ry + sy
  return -approach
}

/** Make sure the ball leaves along `n` at `speed` at least: the kick a bumper or a sling adds. */
export function kick(ball: Ball, nx: number, ny: number, speed: number): void {
  const along = ball.vx * nx + ball.vy * ny
  if (along >= speed) return
  ball.vx += nx * (speed - along)
  ball.vy += ny * (speed - along)
}
