import { BALL_RADIUS, BAR_RADIUS, type Hole, type Point } from './hole'
import { edge, edgeNormal, pitEdge } from './shape'
import { slope } from './terrain'

/**
 * A golf ball on a hilly carpet, in two dimensions.
 *
 * The ball never leaves the ground - mini golf is a game of rolling - so its
 * state is a point and a velocity in x/z, and height is only ever looked up.
 * Hills pull it along their slope (5/7 of g, which is what a rolling solid
 * sphere feels), the carpet slows it with a constant drag plus one that grows
 * with speed, and the walls, posts and windmills push it back out and bounce
 * it. Steps are small and fixed (see ./session), so at the fastest putt the
 * ball moves about half its radius a step and cannot tunnel through a wall.
 *
 * "Stopped" is generous on purpose: a ball creeping round a bowl for ten
 * seconds is accurate and miserable, so anything barely moving for a second
 * is done.
 */

export type Ball = Point & {
  vx: number
  vz: number
  moving: boolean
  /** Seconds spent crawling; past a threshold the ball is called still. */
  crawl: number
  /**
   * Bumper kicks left this putt. A post adds speed, and a post in a bowl
   * would otherwise be a perpetual-motion machine: the ball rolls back into
   * it for ever.
   */
  kicks: number
}

/** The cup as it is right now - it grows, pulls and even moves when it pities you (./pity). */
export type Cup = Point & {
  r: number
  magnet: number
  pull: number
  capture: number
}

export type HitKind = 'wall' | 'bumper' | 'spinner' | 'pad' | 'lip'
export type Hit = { kind: HitKind; strength: number }

export type Outcome = 'rolling' | 'stopped' | 'sunk' | 'fell'

const GRAVITY = 9.81 * (5 / 7)
export const ROLL = 0.45
export const DRAG = 0.6
const STATIC = 0.55
const WALL_BOUNCE = 0.7
const BAR_BOUNCE = 0.6
const BUMPER_KICK = 1.4
const PAD_PUSH = 9
export const MAX_SPEED = 9
export const KICKS = 3

const NORMAL: Point = { x: 0, z: 0 }
const GRADE: Point = { x: 0, z: 0 }

export function newBall(at: Point): Ball {
  return {
    x: at.x,
    z: at.z,
    vx: 0,
    vz: 0,
    moving: false,
    crawl: 0,
    kicks: KICKS,
  }
}

/** The windmill's bar at a moment: the unit direction of its arm. */
export function barAngle(spinner: Hole['spinners'][number], time: number): number {
  return spinner.phase + spinner.speed * time
}

/** Push the ball out of anything solid and bounce it. Runs even for a ball at rest: windmills move. */
function collide(hole: Hole, ball: Ball, time: number, hits: Hit[]): void {
  // Walls: the fairway's own edge.
  const out = edge(hole, ball.x, ball.z)
  if (out > -BALL_RADIUS) {
    edgeNormal(hole, ball.x, ball.z, NORMAL)
    const push = out + BALL_RADIUS
    ball.x -= NORMAL.x * push
    ball.z -= NORMAL.z * push
    const into = ball.vx * NORMAL.x + ball.vz * NORMAL.z
    if (into > 0) {
      ball.vx -= (1 + WALL_BOUNCE) * into * NORMAL.x
      ball.vz -= (1 + WALL_BOUNCE) * into * NORMAL.z
      ball.vx *= 0.96
      ball.vz *= 0.96
      hits.push({ kind: 'wall', strength: into })
    }
  }

  // Posts: round, and livelier than what hit them.
  for (const bumper of hole.bumpers) {
    const dx = ball.x - bumper.x
    const dz = ball.z - bumper.z
    const distance = Math.hypot(dx, dz)
    const reach = bumper.r + BALL_RADIUS
    if (distance >= reach || distance === 0) continue
    const nx = dx / distance
    const nz = dz / distance
    ball.x = bumper.x + nx * reach
    ball.z = bumper.z + nz * reach
    const into = -(ball.vx * nx + ball.vz * nz)
    if (into > 0) {
      const kick = ball.kicks > 0 && into > 0.3 ? BUMPER_KICK : 0
      if (kick > 0) ball.kicks -= 1
      ball.vx += ((1 + WALL_BOUNCE) * into + kick) * nx
      ball.vz += ((1 + WALL_BOUNCE) * into + kick) * nz
      ball.moving = true
      hits.push({ kind: 'bumper', strength: into + kick })
    }
  }

  // Windmills: a turning capsule, which can hit a ball that was minding its own business.
  for (const spinner of hole.spinners) {
    const angle = barAngle(spinner, time)
    const ux = Math.cos(angle)
    const uz = Math.sin(angle)
    const along = Math.max(-spinner.arm, Math.min(spinner.arm, (ball.x - spinner.x) * ux + (ball.z - spinner.z) * uz))
    const qx = spinner.x + ux * along
    const qz = spinner.z + uz * along
    const dx = ball.x - qx
    const dz = ball.z - qz
    const distance = Math.hypot(dx, dz)
    const reach = BAR_RADIUS + BALL_RADIUS
    if (distance >= reach || distance === 0) continue
    const nx = dx / distance
    const nz = dz / distance
    ball.x = qx + nx * reach
    ball.z = qz + nz * reach
    // The bar's own velocity where it touched: ω × r.
    const bx = -spinner.speed * (qz - spinner.z)
    const bz = spinner.speed * (qx - spinner.x)
    const closing = (ball.vx - bx) * nx + (ball.vz - bz) * nz
    if (closing < 0) {
      ball.vx -= (1 + BAR_BOUNCE) * closing * nx
      ball.vz -= (1 + BAR_BOUNCE) * closing * nz
      ball.moving = true
      hits.push({ kind: 'spinner', strength: -closing })
    }
  }
}

/** One fixed step. */
export function step(hole: Hole, ball: Ball, cup: Cup, time: number, dt: number, hits: Hit[]): Outcome {
  if (!ball.moving) {
    collide(hole, ball, time, hits)
    return ball.moving ? 'rolling' : 'stopped'
  }

  slope(hole, ball.x, ball.z, GRADE)
  let ax = -GRAVITY * GRADE.x
  let az = -GRAVITY * GRADE.z
  const downhill = Math.hypot(ax, az)

  // Boost strips.
  let boosted = false
  for (const pad of hole.pads) {
    const rx = ball.x - pad.x
    const rz = ball.z - pad.z
    const along = rx * pad.dx + rz * pad.dz
    const across = -rx * pad.dz + rz * pad.dx
    if (Math.abs(along) < pad.length / 2 && Math.abs(across) < pad.width / 2) {
      ax += pad.dx * PAD_PUSH
      az += pad.dz * PAD_PUSH
      if (!boosted) hits.push({ kind: 'pad', strength: 1 })
      boosted = true
    }
  }

  // The cup, and its pity: a pull toward it from further out the sorrier it is.
  const cx = cup.x - ball.x
  const cz = cup.z - ball.z
  const toCup = Math.hypot(cx, cz)
  if (toCup > 1e-4 && toCup < cup.magnet) {
    const pull = cup.pull * (1 - toCup / cup.magnet)
    ax += (cx / toCup) * pull
    az += (cz / toCup) * pull
  }

  // Pit rims lean inward, so grazing one is a real risk.
  const overPit = pitEdge(hole, ball.x, ball.z)
  if (overPit < BALL_RADIUS * 0.5) {
    for (const pit of hole.pits) {
      const px = pit.x - ball.x
      const pz = pit.z - ball.z
      const distance = Math.hypot(px, pz)
      if (distance > 1e-4 && distance < pit.r + BALL_RADIUS) {
        ax += (px / distance) * 3
        az += (pz / distance) * 3
      }
    }
  }

  ball.vx += ax * dt
  ball.vz += az * dt

  // Carpet: take speed off without ever reversing it.
  let speed = Math.hypot(ball.vx, ball.vz)
  if (speed > 0) {
    const slowed = Math.max(0, speed - (ROLL + DRAG * speed) * dt)
    const keep = slowed / speed
    ball.vx *= keep
    ball.vz *= keep
    speed = slowed
  }
  if (speed > MAX_SPEED) {
    ball.vx *= MAX_SPEED / speed
    ball.vz *= MAX_SPEED / speed
    speed = MAX_SPEED
  }

  ball.x += ball.vx * dt
  ball.z += ball.vz * dt
  collide(hole, ball, time, hits)

  if (!Number.isFinite(ball.x) || !Number.isFinite(ball.z) || edge(hole, ball.x, ball.z) > 0.25) return 'fell'
  if (pitEdge(hole, ball.x, ball.z) < -BALL_RADIUS * 0.4) return 'fell'

  const nearCup = Math.hypot(cup.x - ball.x, cup.z - ball.z)
  if (nearCup < cup.r) {
    if (speed < cup.capture) return 'sunk'
    // Too hot: the lip grabs and flings it round instead.
    ball.vx += ((cup.x - ball.x) / Math.max(nearCup, 1e-4)) * 14 * dt
    ball.vz += ((cup.z - ball.z) / Math.max(nearCup, 1e-4)) * 14 * dt
    hits.push({ kind: 'lip', strength: speed })
  }

  ball.crawl = speed < 0.14 ? ball.crawl + dt : 0
  if ((speed < 0.05 && downhill < STATIC && !boosted) || ball.crawl > 1.1) {
    ball.vx = 0
    ball.vz = 0
    ball.moving = false
    ball.crawl = 0
    return 'stopped'
  }
  return 'rolling'
}

/** A putt: the slingshot's power 0..1 becomes a launch speed, eased so short putts can be gentle. */
export function launchSpeed(power: number): number {
  const clamped = Math.max(0, Math.min(1, power))
  return 0.35 + clamped ** 1.6 * (MAX_SPEED - 1)
}
