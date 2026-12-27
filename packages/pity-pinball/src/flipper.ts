import type { FlipperSpec, Point } from './table'

/**
 * A flipper in motion: where it points, how fast it is turning, whether the
 * button is down.
 *
 * Angles are kept *local* - from the horizontal, toward the middle of the
 * table, so both flippers rest at the same negative number and both flip to
 * the same positive one. The mirror happens once, in `direction`, and the
 * turning speed in world terms is `spin`: the left flipper turns
 * anticlockwise to flip, the right one clockwise, and the bounce needs to
 * know which.
 *
 * Up fast, down slower: a real flipper's coil slams it up and a spring lets
 * it fall, and the difference is what makes a tap-pass possible.
 */

export const FLIP_SPEED = 42
export const FALL_SPEED = 24

export type Flipper = {
  spec: FlipperSpec
  angle: number
  /** Local radians per second, positive while flipping up. */
  turning: number
  held: boolean
  /** 1, or a bit more once the machine starts feeling sorry. */
  scale: number
}

export function newFlipper(spec: FlipperSpec): Flipper {
  return { spec, angle: spec.rest, turning: 0, held: false, scale: 1 }
}

export function direction(flipper: Flipper, angle = flipper.angle): Point {
  const side = flipper.spec.side === 'left' ? 1 : -1
  return { x: side * Math.cos(angle), y: Math.sin(angle) }
}

/** World angular velocity: anticlockwise positive. */
export function spin(flipper: Flipper): number {
  return flipper.spec.side === 'left' ? flipper.turning : -flipper.turning
}

export function tip(flipper: Flipper): Point {
  const along = direction(flipper)
  const length = flipper.spec.length * flipper.scale
  return { x: flipper.spec.pivot.x + along.x * length, y: flipper.spec.pivot.y + along.y * length }
}

export function moveFlipper(flipper: Flipper, dt: number): void {
  const { rest, up } = flipper.spec
  const target = flipper.held ? up : rest
  const speed = flipper.held ? FLIP_SPEED : FALL_SPEED
  const before = flipper.angle
  const gap = target - before
  const step = Math.sign(gap) * Math.min(Math.abs(gap), speed * dt)
  flipper.angle = before + step
  flipper.turning = step / dt
}
