import { makeBall, makePin, topple, type Ball, type Pin } from './bodies'
import { collide, wall } from './contact'
import {
  APPROACH_Y, BACK_END, DECK, GUTTER_MID, GUTTER_OUT, LANE_HALF, PIT, RACK,
} from './lane'

/**
 * One ball, the pins, and a step function that moves them.
 *
 * Fixed sub-steps of 1/600 s, however long the frame was: a ball at full pace
 * covers less than a pin's radius in one, so nothing tunnels and nothing
 * needs a swept test. With eleven bodies that is fifty-five pairs a sub-step,
 * which is nothing.
 */
export interface World {
  ball: Ball
  pins: Pin[]
  /** Whether the pity bumpers are up for this ball. */
  bumpers: boolean
  /**
   * The pinsetter has the standing pins up in the machine while the deck is
   * swept. They are out of reach of the rake and of anything it shoves.
   */
  lifted: boolean
  /** Contact speeds since the last time someone drained them: the sound. */
  hits: number[]
}

/** Below this closing speed a standing pin rocks instead of falling. */
const TOPPLE = 0.33
/** Sideways pull at full spin once the ball is off the oil, lane widths/s². */
const HOOK = 2.1
const SUB = 1 / 600

export function makeWorld(): World {
  return { ball: makeBall(0, APPROACH_Y), pins: RACK.map(makePin), bumpers: false, lifted: false, hits: [] }
}

function knock(pin: Pin, speed: number, nx: number, ny: number) {
  if (!pin.standing) return
  if (speed > TOPPLE) {
    // Over it goes, the way it is now moving, or the way it was pushed.
    const moving = Math.hypot(pin.vx, pin.vy) > 0.05
    topple(pin, moving ? pin.vx : nx, moving ? pin.vy : ny)
  } else if (speed > 0.02) {
    pin.wobble = Math.min(1, pin.wobble + speed * 3)
    pin.wobbleA = Math.atan2(ny, nx)
  }
}

function stepBall(world: World, dt: number) {
  const ball = world.ball
  if (ball.gone) return
  if (ball.gutter) {
    // In the channel: no hook, no pins, just down to the pit.
    ball.x += (ball.gutter * GUTTER_MID - ball.x) * Math.min(1, dt * 14)
    ball.vx = 0
  } else {
    if (ball.y > BACK_END && ball.y < DECK) ball.vx += ball.spin * HOOK * dt
    if (world.bumpers && ball.y < PIT) {
      const edge = LANE_HALF - ball.r
      if (Math.abs(ball.x) > edge) {
        ball.x = Math.sign(ball.x) * edge
        if (ball.vx * ball.x > 0) {
          world.hits.push(Math.abs(ball.vx) * 0.6)
          ball.vx *= -0.55
        }
      }
    } else if (Math.abs(ball.x) > LANE_HALF && ball.y < PIT) {
      ball.gutter = ball.x > 0 ? 1 : -1
    }
  }
  const drag = 1 - 0.04 * dt
  ball.vx *= drag
  ball.vy *= drag
  ball.x += ball.vx * dt
  ball.y += ball.vy * dt
  if (ball.y > PIT + ball.r) ball.gone = true

  // Rolling without slipping turns it about the horizontal axis across its
  // path; spin adds a turn about the path itself, which is what a hook ball
  // looks like from above.
  const speed = Math.hypot(ball.vx, ball.vy)
  if (speed > 1e-4) {
    const wx = -ball.vy / ball.r + (ball.vx / speed) * ball.spin * 4
    const wy = ball.vx / ball.r + (ball.vy / speed) * ball.spin * 4
    const [qw, qx, qy, qz] = ball.q
    const h = dt / 2
    const nw = qw + h * (-wx * qx - wy * qy)
    const nx = qx + h * (wx * qw + wy * qz)
    const ny = qy + h * (wy * qw - wx * qz)
    const nz = qz + h * (wx * qy - wy * qx)
    const len = Math.hypot(nw, nx, ny, nz) || 1
    ball.q = [nw / len, nx / len, ny / len, nz / len]
  }
}

function stepPin(pin: Pin, dt: number) {
  if (pin.gone) return
  if (pin.standing) {
    // On its base, on maple: a soft knock shuffles it, then it stops.
    const k = Math.exp(-10 * dt)
    pin.vx *= k
    pin.vy *= k
    if (Math.abs(pin.x) > LANE_HALF) topple(pin, Math.sign(pin.x), 0)
  } else {
    const k = Math.exp(-1.9 * dt)
    pin.vx *= k
    pin.vy *= k
    pin.w *= Math.exp(-2.6 * dt)
    const speed = Math.hypot(pin.vx, pin.vy)
    if (speed > 0) {
      const slow = Math.max(0, 1 - (0.35 * dt) / speed)
      pin.vx *= slow
      pin.vy *= slow
    }
  }
  pin.wobble *= Math.exp(-3.5 * dt)
  pin.x += pin.vx * dt
  pin.y += pin.vy * dt
  pin.a += pin.w * dt
  if (pin.y > PIT + 0.05) pin.gone = true
}

function sub(world: World, dt: number) {
  stepBall(world, dt)
  for (const pin of world.pins) stepPin(pin, dt)

  const live = world.pins.filter(p => !p.gone && !(world.lifted && p.standing))
  for (const pin of live) {
    const hit = wall(pin, GUTTER_OUT, 0.45)
    if (hit > 0.2) world.hits.push(hit * 0.5)
  }

  const ball = world.ball
  if (!ball.gone && !ball.gutter) {
    for (const pin of live) {
      const hit = collide(ball, pin, 0.72)
      if (!hit) continue
      if (hit.speed > 0.05) world.hits.push(hit.speed)
      knock(pin, hit.speed, hit.nx, hit.ny)
    }
  }
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i]
      const b = live[j]
      const hit = collide(a, b, 0.6)
      if (!hit) continue
      if (hit.speed > 0.08) world.hits.push(hit.speed * 0.8)
      knock(a, hit.speed, -hit.nx, -hit.ny)
      knock(b, hit.speed, hit.nx, hit.ny)
    }
  }
}

export function step(world: World, dt: number) {
  const n = Math.max(1, Math.ceil(dt / SUB))
  for (let i = 0; i < n; i++) sub(world, dt / n)
}

/** Nothing on the deck is still moving enough to change the count. */
export function quiet(world: World): boolean {
  return world.pins.every(
    p => p.gone || (Math.hypot(p.vx, p.vy) < 0.04 && Math.abs(p.w) < 0.4),
  )
}
