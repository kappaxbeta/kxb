import { turnTo, wrap, type Field } from './field'

/**
 * The ship: turn, push, coast.
 *
 * It keeps going when you stop pushing - that is the whole game - but not
 * for ever: a little drag forgives a long burn, because the pity starts
 * before the first crash.
 */

export interface Controls {
  /** -1 to 1 from the keys. */
  turn: number
  /** A heading to swing round to, from a pointer or a stick; wins over `turn`. */
  heading: number | null
  /** 0 to 1. */
  thrust: number
  fire: boolean
  /** True for one tick: jump somewhere else, right now. */
  warp: boolean
}

export const IDLE: Controls = { turn: 0, heading: null, thrust: 0, fire: false, warp: false }

export interface Ship {
  x: number
  y: number
  vx: number
  vy: number
  /** Heading in radians; up is -PI / 2. */
  angle: number
  /** How hard the engine is burning, for the flame and the noise. */
  thrust: number
  /** Seconds until it can fire again. */
  cooldown: number
  /** Seconds until it can warp again. */
  warpWait: number
  /** Seconds nothing can touch it. */
  safe: number
  bubble: boolean
}

export const SHIP_R = 5
/** Nose to middle, which is where a shot leaves. */
export const SHIP_NOSE = 8

const TURN = 4.7
/** A pointer says where, not how: the nose gets there faster than the keys would. */
const SWING = 9
const PUSH = 165
const DRAG = 0.55
const TOP_SPEED = 175

export const newShip = (field: Field): Ship => ({
  x: field.w / 2,
  y: field.h / 2,
  vx: 0,
  vy: 0,
  angle: -Math.PI / 2,
  thrust: 0,
  cooldown: 0,
  warpWait: 0,
  safe: 0,
  bubble: false,
})

export function flyShip(s: Ship, c: Controls, field: Field, dt: number) {
  if (c.heading !== null) {
    const off = turnTo(s.angle, c.heading)
    s.angle += Math.sign(off) * Math.min(Math.abs(off), SWING * dt)
  } else s.angle += c.turn * TURN * dt

  s.thrust = c.thrust
  s.vx += Math.cos(s.angle) * PUSH * c.thrust * dt
  s.vy += Math.sin(s.angle) * PUSH * c.thrust * dt
  const keep = Math.exp(-DRAG * dt)
  const speed = Math.hypot(s.vx, s.vy) * keep
  const limit = speed > TOP_SPEED ? TOP_SPEED / speed : 1
  s.vx *= keep * limit
  s.vy *= keep * limit
  s.x = wrap(s.x + s.vx * dt, field.w)
  s.y = wrap(s.y + s.vy * dt, field.h)

  s.cooldown = Math.max(0, s.cooldown - dt)
  s.warpWait = Math.max(0, s.warpWait - dt)
  s.safe = Math.max(0, s.safe - dt)
}
