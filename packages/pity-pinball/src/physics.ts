import { type Ball, bounce, kick, nearest } from './collide'
import { type Flipper, moveFlipper, newFlipper, spin, tip } from './flipper'
import {
  BALL_RADIUS,
  BUMPERS,
  DRAIN_Y,
  FLIPPERS,
  GRAVITY,
  KICKBACKS,
  LANE,
  MERCY_POST,
  PLUNGER_REST,
  POSTS,
  ROLLOVERS,
  SUN,
  type Circle,
  type Segment,
  walls,
} from './table'

/**
 * One ball on one table, stepped at a fixed rate.
 *
 * Six hundred steps a second, always, however fast the screen runs. A ball
 * off a bumper moves at about forty units a second and is a quarter of a unit
 * across, so anything coarser lets it step clean through a wall between two
 * looks - and a fixed step is also what makes a test of this file mean the
 * same thing as a game on a phone.
 *
 * The physics does not score and does not know about balls left or pity. It
 * says what happened - "bumper 2, hard", "rolled over lane 1", "drained" -
 * into `events`, and ./session decides what that is worth.
 */

export const STEP = 1 / 600
const MAX_SPEED = 72
const WALL = 0.05

export type Hit =
  | { kind: 'wall' | 'rubber' | 'post' | 'flipper' | 'gate'; strength: number }
  | { kind: 'bumper' | 'sling' | 'target'; id: number; strength: number }

export type Happening =
  | Hit
  | { kind: 'rollover'; id: number }
  | { kind: 'sun' }
  | { kind: 'eject' }
  | { kind: 'kickback'; id: number }
  | { kind: 'launch'; power: number }
  | { kind: 'drain' }

export type World = {
  ball: Ball
  live: boolean
  flippers: Flipper[]
  segments: Segment[]
  /** Raised between the flippers once the machine feels sorry enough. */
  mercy: boolean
  /** Which outlane kickers are loaded. */
  kickbacks: [boolean, boolean]
  /** How far the plunger is drawn (0..1) and whether it is being held. */
  plunger: { charge: number; pulling: boolean }
  /** Seconds the sun has held the ball, or null when it is not holding it. */
  held: number | null
  /** Ejects so far: they alternate sides, so the sun is not a coin toss. */
  ejects: number
  /** The sun will not catch again until this reaches zero. */
  sunCooldown: number
  /** Which rollover sensors the ball was over last step, so a lane counts on the way in. */
  over: boolean[]
  events: Happening[]
}

export function newWorld(): World {
  return {
    ball: { x: PLUNGER_REST.x, y: PLUNGER_REST.y, vx: 0, vy: 0 },
    live: true,
    flippers: FLIPPERS.map(newFlipper),
    segments: walls(),
    mercy: false,
    kickbacks: [false, false],
    plunger: { charge: 0, pulling: false },
    held: null,
    ejects: 0,
    sunCooldown: 0,
    over: ROLLOVERS.map(() => false),
    events: [],
  }
}

/** A fresh ball on the plunger. */
export function serve(world: World): void {
  world.ball = { x: PLUNGER_REST.x, y: PLUNGER_REST.y, vx: 0, vy: 0 }
  world.live = true
  world.held = null
  world.plunger.charge = 0
}

export function inLane(world: World): boolean {
  return world.ball.x > LANE.inner + BALL_RADIUS * 0.5 && world.ball.y < LANE.top
}

/** On the plunger's tip, where a pull can reach it. */
function onPlunger(world: World): boolean {
  return inLane(world) && world.ball.y < LANE.floor + 1.1
}

const RESTITUTION: Record<Segment['kind'], number> = {
  wall: 0.42,
  rubber: 0.72,
  sling: 0.7,
  gate: 0.3,
  target: 0.55,
}

function hitSegment(world: World, segment: Segment): void {
  const ball = world.ball
  const point = nearest(segment.a, segment.b, ball.x, ball.y)
  let dx = ball.x - point.x
  let dy = ball.y - point.y
  const distance = Math.hypot(dx, dy)
  const reach = BALL_RADIUS + WALL
  if (distance >= reach || distance === 0) return

  if (segment.kind === 'gate') {
    // Only a ball on the gate's left-hand side is stopped: one coming back down, not one leaving the lane.
    const ex = segment.b.x - segment.a.x
    const ey = segment.b.y - segment.a.y
    if ((ball.x - segment.a.x) * -ey + (ball.y - segment.a.y) * ex <= 0) return
  }

  dx /= distance
  dy /= distance
  const strength = bounce(ball, dx, dy, reach - distance, RESTITUTION[segment.kind])
  if (segment.kind === 'sling') {
    if (strength > 1.6) {
      kick(ball, dx, dy, 13)
      world.events.push({ kind: 'sling', id: segment.id ?? 0, strength })
    }
    return
  }
  if (segment.kind === 'target') {
    if (strength > 0.9) world.events.push({ kind: 'target', id: segment.id ?? 0, strength })
    return
  }
  if (strength > 0.9) world.events.push({ kind: segment.kind, strength })
}

/** Ball against a round thing: returns the approach speed and the normal, or null when not touching. */
function hitCircle(world: World, circle: Circle, e: number): { strength: number; nx: number; ny: number } | null {
  const ball = world.ball
  let dx = ball.x - circle.x
  let dy = ball.y - circle.y
  const distance = Math.hypot(dx, dy)
  const reach = BALL_RADIUS + circle.r
  if (distance >= reach || distance === 0) return null
  dx /= distance
  dy /= distance
  return { strength: bounce(ball, dx, dy, reach - distance, e), nx: dx, ny: dy }
}

function hitFlipper(world: World, flipper: Flipper): void {
  const ball = world.ball
  const { pivot, r0, r1 } = flipper.spec
  const end = tip(flipper)
  const point = nearest(pivot, end, ball.x, ball.y)
  const radius = (r0 + (r1 - r0) * point.t) * flipper.scale
  let dx = ball.x - point.x
  let dy = ball.y - point.y
  const distance = Math.hypot(dx, dy)
  const reach = BALL_RADIUS + radius
  if (distance >= reach || distance === 0) return
  dx /= distance
  dy /= distance
  // The rubber's own speed where the ball touched it: ω × r.
  const omega = spin(flipper)
  const cx = point.x + dx * radius - pivot.x
  const cy = point.y + dy * radius - pivot.y
  const strength = bounce(ball, dx, dy, reach - distance, 0.32, 0.06, -omega * cy, omega * cx)
  if (strength > 2) world.events.push({ kind: 'flipper', strength })
}

function sensors(world: World): void {
  const ball = world.ball

  for (const [id, lane] of ROLLOVERS.entries()) {
    const inside = Math.hypot(ball.x - lane.x, ball.y - lane.y) < lane.r
    if (inside && !world.over[id]) world.events.push({ kind: 'rollover', id })
    world.over[id] = inside
  }

  for (const [id, kicker] of KICKBACKS.entries()) {
    if (!world.kickbacks[id] || ball.vy > 0) continue
    if (Math.hypot(ball.x - kicker.x, ball.y - kicker.y) > kicker.r) continue
    world.kickbacks[id] = false
    ball.vx = 0
    ball.vy = 27
    world.events.push({ kind: 'kickback', id })
  }

  if (world.held == null && world.sunCooldown <= 0) {
    const close = Math.hypot(ball.x - SUN.x, ball.y - SUN.y) < SUN.r
    if (close && Math.hypot(ball.vx, ball.vy) < 20) {
      world.held = 0
      world.events.push({ kind: 'sun' })
    }
  }

  if (ball.y < DRAIN_Y) {
    world.live = false
    world.events.push({ kind: 'drain' })
  }
}

function plunge(world: World, dt: number): void {
  const plunger = world.plunger
  if (plunger.pulling) {
    plunger.charge = Math.min(1, plunger.charge + dt / 1.1)
    return
  }
  if (plunger.charge === 0) return
  if (onPlunger(world)) {
    const power = plunger.charge
    world.ball.vy = 21 + 15 * power
    world.ball.vx = 0
    world.events.push({ kind: 'launch', power })
  }
  plunger.charge = 0
}

/** One fixed step. */
export function step(world: World, dt = STEP): void {
  for (const flipper of world.flippers) moveFlipper(flipper, dt)
  plunge(world, dt)
  if (!world.live) return

  const ball = world.ball
  if (world.held != null) {
    world.held += dt
    ball.x = SUN.x
    ball.y = SUN.y
    ball.vx = 0
    ball.vy = 0
    if (world.held > 1.3) {
      // Out at a flipper: alternate sides, a little different each time.
      const side = world.ejects % 2 === 0 ? -1 : 1
      world.ejects += 1
      ball.vx = side * (2.6 + (world.ejects % 3) * 0.5)
      ball.vy = -6.5
      world.held = null
      world.sunCooldown = 0.6
      world.events.push({ kind: 'eject' })
    }
    return
  }
  world.sunCooldown = Math.max(0, world.sunCooldown - dt)

  if (onPlunger(world) && world.plunger.pulling) {
    // Drawn back with the plunger, not rolling about on it.
    ball.vy = Math.min(ball.vy, 0)
  }

  ball.vy -= GRAVITY * dt
  const speed = Math.hypot(ball.vx, ball.vy)
  if (speed > MAX_SPEED) {
    ball.vx *= MAX_SPEED / speed
    ball.vy *= MAX_SPEED / speed
  }
  ball.x += ball.vx * dt
  ball.y += ball.vy * dt

  for (const segment of world.segments) hitSegment(world, segment)

  for (const [id, bumper] of BUMPERS.entries()) {
    const contact = hitCircle(world, bumper, 0.6)
    if (!contact) continue
    kick(ball, contact.nx, contact.ny, 15.5)
    world.events.push({ kind: 'bumper', id, strength: contact.strength })
  }
  for (const post of POSTS) {
    const contact = hitCircle(world, post, 0.6)
    if (contact && contact.strength > 0.9) world.events.push({ kind: 'post', strength: contact.strength })
  }
  if (world.mercy) {
    const contact = hitCircle(world, MERCY_POST, 0.5)
    if (contact && contact.strength > 0.9) world.events.push({ kind: 'post', strength: contact.strength })
  }

  for (const flipper of world.flippers) hitFlipper(world, flipper)

  sensors(world)
}

/** Advance by `seconds` in fixed steps; returns the leftover to carry into the next call. */
export function advance(world: World, seconds: number, carry = 0): number {
  let left = carry + seconds
  while (left >= STEP) {
    step(world)
    left -= STEP
  }
  return left
}
