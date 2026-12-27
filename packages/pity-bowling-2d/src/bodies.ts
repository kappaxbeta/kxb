import { BALL_R, PIN_FALLEN_R, PIN_HALF, PIN_R, type Spot } from './lane'

/**
 * The things on the lane: one ball and up to ten pins.
 *
 * Every body is a capsule - a segment of length `2 * half` at angle `a`, fat
 * by `r` - and a circle is just a capsule with no spine. That one shape is the
 * reason the solver in ./contact is a single function: a standing pin is a
 * circle, the same pin a moment later lying on its side is a capsule, and
 * nothing that collides with it has to know which.
 */
export interface Body {
  x: number
  y: number
  vx: number
  vy: number
  /** Facing of the spine: for a fallen pin, the direction from base to head. */
  a: number
  /** Spin about the vertical, radians per second. */
  w: number
  r: number
  half: number
  invM: number
  /** Zero for anything that may not turn: the ball, and a pin still standing. */
  invI: number
}

export interface Pin extends Body {
  spot: Spot
  standing: boolean
  /** Off the deck: into the pit, or dropped in a gutter. Drawn, never hit. */
  gone: boolean
  /** How hard it is rocking after a hit too soft to knock it over, 0 to 1. */
  wobble: number
  /** Which way it is rocking. */
  wobbleA: number
}

export interface Ball extends Body {
  /** -1 to 1: how hard it will hook, and which way, once it is off the oil. */
  spin: number
  /** 0 on the lane, or the side of the gutter it is riding in. */
  gutter: -1 | 0 | 1
  gone: boolean
  /** Orientation as a quaternion [w, x, y, z], kept only to draw it rolling. */
  q: [number, number, number, number]
}

const BALL_MASS = 7
const PIN_MASS = 1.5

export function makeBall(x: number, y: number): Ball {
  return {
    x, y, vx: 0, vy: 0, a: 0, w: 0,
    r: BALL_R, half: 0,
    invM: 1 / BALL_MASS, invI: 0,
    spin: 0, gutter: 0, gone: false,
    q: [1, 0, 0, 0],
  }
}

export function makePin(spot: Spot): Pin {
  return {
    x: spot.x, y: spot.y, vx: 0, vy: 0, a: Math.PI / 2, w: 0,
    r: PIN_R, half: 0,
    invM: 1 / PIN_MASS, invI: 0,
    spot, standing: true, gone: false, wobble: 0, wobbleA: 0,
  }
}

/**
 * Knock a pin over, toward (dx, dy).
 *
 * It falls about its base, so the base stays roughly where it stood and the
 * middle of the capsule lands half a pin further along - which is also what
 * throws it into whatever is standing next to it.
 */
export function topple(pin: Pin, dx: number, dy: number) {
  if (!pin.standing) return
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  pin.standing = false
  pin.wobble = 0
  pin.a = Math.atan2(uy, ux)
  pin.r = PIN_FALLEN_R
  pin.half = PIN_HALF
  pin.x += ux * PIN_HALF * 0.7
  pin.y += uy * PIN_HALF * 0.7
  const length = 2 * PIN_HALF
  pin.invI = 1 / (PIN_MASS * ((length * length) / 12 + (PIN_FALLEN_R * PIN_FALLEN_R) / 4))
  // A tumble is never perfectly straight.
  pin.w += (Math.random() - 0.5) * 10
}

/** The two ends of a body's spine. */
export function ends(b: Body): [number, number, number, number] {
  const cx = Math.cos(b.a) * b.half
  const cy = Math.sin(b.a) * b.half
  return [b.x - cx, b.y - cy, b.x + cx, b.y + cy]
}
