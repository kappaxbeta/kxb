import {
  BALL_MASS,
  BALL_RADIUS,
  GRAVITY,
  GUTTER_RADIUS,
  KICKBACK_X,
  LANE_HALF,
  PIN_BELLY,
  PIN_CENTRE,
  PIN_HEIGHT,
  PIN_MASS,
  PIT_Z,
  RACK,
  APPROACH,
} from './lane'

/**
 * A bowling lane, simulated from above.
 *
 * Not a rigid-body engine, on purpose. Everything that matters in bowling
 * happens on a flat floor: the ball rolls on it, the pins slide on it and
 * collide across it, and the only thing that is genuinely three-dimensional -
 * a pin going over - is one angle. So the world is two-dimensional collisions
 * between circles, plus a tilt per pin, plus a height for the ball while it is
 * in the air on its way out of somebody's hand. That is a few hundred lines
 * that run at 240 Hz for nothing, are deterministic, and can be tested without
 * a GPU - where a general engine would be a dependency the size of the rest of
 * the game, tuned for crates rather than for pins.
 *
 * A pin is a stack of four circles along its axis: base, belly, neck, head.
 * Upright, they all sit on top of each other and the pin is a disc the size of
 * its belly. As it tips, they fan out along the direction it is falling, and
 * lying down it is a capsule-ish row of them - which is what lets a pin on its
 * side sweep its neighbours, the thing that makes strikes happen at all.
 *
 * The simulation owns no clock and no randomness: `step` is a pure function of
 * the world and a dt, mutated in place because it runs nine hundred times a
 * second and allocating there would be the whole cost.
 */

export type Ball = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  /** −1 hooks hard left, +1 hard right. Takes hold once the ball leaves the oil. */
  spin: number
  /** On the lane and moving: the simulation is responsible for it. */
  live: boolean
  /** Dropped off the end, into the pit or out of the world. */
  gone: boolean
  gutter: boolean
  /** Whether it ever got past the foul line - a ball dropped behind it is not a roll. */
  crossed: boolean
}

export type PinState = 'up' | 'down' | 'gone'

export type Pin = {
  /** 0-9, the spot in `RACK` this pin was set on. */
  spot: number
  state: PinState
  /** The base of the pin - the point it pivots on while it tips. */
  x: number
  z: number
  /** Below the deck once it has fallen into the pit or a gutter. */
  y: number
  vx: number
  vz: number
  vy: number
  /** How far over it is: 0 upright, π/2 lying down. */
  tilt: number
  tiltV: number
  /** Which way it is leaning, as an angle in the x-z plane (0 = +x, π/2 = +z). */
  heading: number
  /** Yaw rate while lying down, so a pin struck off-centre spins away. */
  spinV: number
}

export type Hit = { strength: number; x: number; z: number; ball: boolean }

export type World = {
  ball: Ball
  pins: Pin[]
  /** Pity bumpers: rails over both gutters for this ball. */
  bumpers: boolean
  /** What collided since the caller last emptied this, for whoever is making the noise. */
  hits: Hit[]
}

/** Where the circles sit along a pin's axis, and how fat the pin is there. */
const PIN_CIRCLES: readonly { along: number; radius: number }[] = [
  { along: 0.02, radius: 0.04 },
  { along: 0.11, radius: PIN_BELLY },
  { along: 0.24, radius: 0.034 },
  { along: 0.34, radius: 0.031 },
]

/** A rod's moment of inertia about its middle - close enough for a pin lying down. */
const PIN_INERTIA = (PIN_MASS * PIN_HEIGHT * PIN_HEIGHT) / 12

/**
 * How a pin stands. Below `TIP` it is wobbling and comes back; past it, it is
 * an inverted pendulum and goes. About eleven degrees, which is where a real
 * pin's base stops being under its weight.
 */
const TIP = 0.19
const WOBBLE_SPRING = 70
const WOBBLE_DAMP = 5
const PENDULUM = (3 * GRAVITY) / (2 * PIN_HEIGHT)
/** Radians a second of lean per metre a second of shove. */
const KICK = 4
const MAX_TILT_V = 22

/** Hook strength, m/s² sideways at full spin, once the ball is off the oil. */
const HOOK = 1.5
/** Where the oil gives out and the hook ramps in. */
const OIL_END = -8
const HOOK_FULL = -13
const BALL_DRAG = 0.12
const PIN_FRICTION = 4
const PIN_DRAG = 0.6
/** A pin moving faster than this is in the air, near enough: it flies the gutter. */
const FLYING = 2.2

const BALL_PIN_BOUNCE = 0.55
const PIN_PIN_BOUNCE = 0.6
const KICKBACK_BOUNCE = 0.5

/** Ball centre height lying in a gutter, which sits below the lane surface. */
const GUTTER_Y = BALL_RADIUS - GUTTER_RADIUS + 0.004

export function newBall(): Ball {
  return {
    x: 0,
    y: BALL_RADIUS,
    z: 0.4,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,
    live: false,
    gone: false,
    gutter: false,
    crossed: false,
  }
}

function pinAt(spot: number): Pin {
  return {
    spot,
    state: 'up',
    x: RACK[spot].x,
    z: RACK[spot].z,
    y: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    tilt: 0,
    tiltV: 0,
    heading: 0,
    spinV: 0,
  }
}

export function newWorld(): World {
  return { ball: newBall(), pins: RACK.map((_, spot) => pinAt(spot)), bumpers: false, hits: [] }
}

/** All ten, where they belong. */
export function rackAll(world: World): void {
  world.pins = RACK.map((_, spot) => pinAt(spot))
}

/**
 * The pinsetter's sweep: whatever is still standing is lifted and set back
 * down upright where it was, and everything else is cleared.
 */
export function keepStanding(world: World): void {
  world.pins = world.pins
    .filter((pin) => standing(pin))
    .map((pin) => ({ ...pinAt(pin.spot), x: pin.x, z: pin.z }))
}

/** Upright enough to count, and still on the deck. */
export function standing(pin: Pin): boolean {
  return pin.state === 'up' && pin.tilt < TIP
}

export function knocked(world: World, before: number): number {
  return before - world.pins.filter(standing).length
}

export type Launch = { x: number; y: number; z: number; vx: number; vy: number; vz: number; spin: number }

/** Let go of the ball, with this much speed and this much spin. */
export function release(world: World, launch: Launch): void {
  Object.assign(world.ball, launch, { live: true, gone: false, gutter: false, crossed: launch.z < 0 })
}

/**
 * Is anything still happening?
 *
 * The ball is done and every pin is either gone or still. Wobbling counts as
 * happening - a pin rocking at the edge of going over is the most watched
 * second in the game, and calling the count before it decides is the one
 * thing nobody would forgive.
 */
export function quiet(world: World): boolean {
  if (world.ball.live) return false
  for (const pin of world.pins) {
    if (pin.state === 'gone') {
      if (pin.y > -0.5) return false
      continue
    }
    if (Math.hypot(pin.vx, pin.vz) > 0.03) return false
    if (Math.abs(pin.tiltV) > 0.08) return false
    if (pin.state === 'up' && pin.tilt > 0.01 && pin.tilt < TIP) return false
    if (Math.abs(pin.spinV) > 0.1) return false
  }
  return true
}

/**
 * Advance by dt seconds. Small dts please - the caller sub-steps at 240 Hz.
 * Collisions pile up in `world.hits` until the caller empties it, so a frame
 * of several steps still hears every one.
 */
export function step(world: World, dt: number): void {
  moveBall(world, dt)
  for (const pin of world.pins) movePin(pin, dt)
  collide(world)
}

function moveBall(world: World, dt: number): void {
  const ball = world.ball
  if (!ball.live) return

  // In the air: it falls, and lands where it lands.
  const floor = ball.gutter ? GUTTER_Y : BALL_RADIUS
  if (ball.y > floor + 1e-4 || ball.vy > 0) {
    ball.vy -= GRAVITY * dt
    ball.y += ball.vy * dt
    if (ball.y <= floor) {
      ball.y = floor
      // A thrown ball bounces once, low, and then rolls. Dropped from a hand
      // in a headset, the bounce is what tells you it is heavy.
      ball.vy = ball.vy < -1 ? -ball.vy * 0.2 : 0
      // Landing off the lane past the foul line is a gutter ball, full stop.
      if (!ball.gutter && Math.abs(ball.x) > LANE_HALF && ball.z < 0) enterGutter(ball)
    }
  }

  const rolling = ball.y <= floor + 1e-3

  if (rolling) {
    // Off the oil, the spin bites and the ball curves.
    if (!ball.gutter) {
      const grip = Math.min(1, Math.max(0, (OIL_END - ball.z) / (OIL_END - HOOK_FULL)))
      ball.vx += ball.spin * HOOK * grip * dt
    }
    const speed = Math.hypot(ball.vx, ball.vz)
    if (speed > 1e-6) {
      const slow = Math.max(0, speed - BALL_DRAG * dt) / speed
      ball.vx *= slow
      ball.vz *= slow
    }
  }

  ball.x += ball.vx * dt
  ball.z += ball.vz * dt
  if (ball.z < 0) ball.crossed = true

  if (ball.gutter) {
    ball.x = Math.sign(ball.x) * (LANE_HALF + GUTTER_RADIUS)
    ball.vx = 0
  } else if (rolling && ball.z < 0) {
    if (world.bumpers && Math.abs(ball.x) + BALL_RADIUS > LANE_HALF + 0.02) {
      // The pity rail. It gives back a little less than it got, so a ball
      // that hits both sides still arrives somewhere near the pins.
      ball.x = Math.sign(ball.x) * (LANE_HALF + 0.02 - BALL_RADIUS)
      ball.vx = -ball.vx * 0.55
      world.hits.push({ strength: Math.abs(ball.vx), x: ball.x, z: ball.z, ball: true })
    } else if (Math.abs(ball.x) > LANE_HALF) {
      enterGutter(ball)
    }
  }

  // Behind you, off the side of the approach, or into the pit: done.
  if (ball.z > APPROACH || (ball.z > 0 && Math.abs(ball.x) > KICKBACK_X + 0.4)) {
    ball.live = false
    ball.gone = true
  }
  if (ball.z < PIT_Z - BALL_RADIUS) {
    ball.live = false
    ball.gone = true
  }
  // Rolled to a stop somewhere on the lane - it happens to the gentlest throws.
  if (rolling && Math.hypot(ball.vx, ball.vz) < 0.05) {
    ball.live = false
  }
}

function enterGutter(ball: Ball): void {
  ball.gutter = true
  ball.x = Math.sign(ball.x) * (LANE_HALF + GUTTER_RADIUS)
  ball.vx = 0
}

function movePin(pin: Pin, dt: number): void {
  if (pin.state === 'gone') {
    // Falling into the pit or a gutter. It is out of the count already; this
    // is only so it is seen to go rather than vanishing.
    if (pin.y > -0.6) {
      pin.vy -= GRAVITY * dt
      pin.y = Math.max(-0.6, pin.y + pin.vy * dt)
      pin.x += pin.vx * dt * 0.5
      pin.z += pin.vz * dt * 0.5
    }
    return
  }

  if (pin.state === 'up') {
    // Wobble back, or go over.
    const accel =
      pin.tilt < TIP
        ? -WOBBLE_SPRING * pin.tilt - WOBBLE_DAMP * pin.tiltV
        : PENDULUM * Math.sin(pin.tilt)
    pin.tiltV += accel * dt
    pin.tilt += pin.tiltV * dt
    if (pin.tilt < 0) {
      // Rocked back through upright: it is now leaning the other way.
      pin.tilt = -pin.tilt
      pin.tiltV = -pin.tiltV
      pin.heading += Math.PI
    }
    if (pin.tilt >= Math.PI / 2) {
      pin.tilt = Math.PI / 2
      pin.tiltV = 0
      pin.state = 'down'
      // The fall pushes the base back the other way a little, which is the
      // little skid a pin does as it lands.
      pin.vx -= Math.cos(pin.heading) * 0.15
      pin.vz -= Math.sin(pin.heading) * 0.15
    }
  }

  // Sliding on the deck.
  const speed = Math.hypot(pin.vx, pin.vz)
  if (speed > 1e-6) {
    // Fast pins are mostly in the air, so only drag slows them; slow ones scrape.
    const friction = speed > FLYING ? 0 : PIN_FRICTION
    const slow = Math.max(0, speed - (friction + PIN_DRAG * speed) * dt) / speed
    pin.vx *= slow
    pin.vz *= slow
  }

  if (pin.state === 'down') {
    // Turn about the middle, not the base: a pin spun on the deck spins in place.
    const cx = pin.x + Math.cos(pin.heading) * PIN_CENTRE + pin.vx * dt
    const cz = pin.z + Math.sin(pin.heading) * PIN_CENTRE + pin.vz * dt
    pin.heading += pin.spinV * dt
    pin.spinV *= Math.max(0, 1 - 2.5 * dt)
    pin.x = cx - Math.cos(pin.heading) * PIN_CENTRE
    pin.z = cz - Math.sin(pin.heading) * PIN_CENTRE
  } else {
    pin.x += pin.vx * dt
    pin.z += pin.vz * dt
  }

  // Off the back of the deck, into the pit.
  const [cx, cz] = centre(pin)
  if (cz < PIT_Z) {
    pin.state = 'gone'
    return
  }

  // The kickbacks either side throw pins back across the deck.
  if (Math.abs(cx) > KICKBACK_X - 0.05) {
    const side = Math.sign(cx)
    if (pin.vx * side > 0) {
      pin.vx = -pin.vx * KICKBACK_BOUNCE
      pin.spinV += pin.vz * 4 * side
    }
    pin.x -= side * (Math.abs(cx) - (KICKBACK_X - 0.05))
  } else if (Math.abs(cx) > LANE_HALF + 0.02 && speed < FLYING) {
    // Slow enough to drop, and over a gutter: it does.
    pin.state = 'gone'
  }
}

/** A pin's centre of weight, in the x-z plane. */
function centre(pin: Pin): [number, number] {
  const out = Math.sin(pin.tilt) * PIN_CENTRE
  return [pin.x + Math.cos(pin.heading) * out, pin.z + Math.sin(pin.heading) * out]
}

/** Scratch for the circles of one pin, so a collision pass allocates nothing. */
type Circle = { x: number; z: number; r: number }
const CIRCLES_A: Circle[] = PIN_CIRCLES.map(() => ({ x: 0, z: 0, r: 0 }))
const CIRCLES_B: Circle[] = PIN_CIRCLES.map(() => ({ x: 0, z: 0, r: 0 }))

function circlesOf(pin: Pin, into: Circle[]): void {
  const lean = Math.sin(pin.tilt)
  const dx = Math.cos(pin.heading) * lean
  const dz = Math.sin(pin.heading) * lean
  for (let index = 0; index < PIN_CIRCLES.length; index += 1) {
    const { along, radius } = PIN_CIRCLES[index]
    into[index].x = pin.x + dx * along
    into[index].z = pin.z + dz * along
    into[index].r = radius
  }
}

type Contact = { nx: number; nz: number; depth: number; px: number; pz: number }

/** The deepest overlap between two sets of circles, or null. */
function deepest(a: readonly Circle[], na: number, b: readonly Circle[], nb: number): Contact | null {
  let best: Contact | null = null
  for (let i = 0; i < na; i += 1) {
    for (let j = 0; j < nb; j += 1) {
      const dx = b[j].x - a[i].x
      const dz = b[j].z - a[i].z
      const reach = a[i].r + b[j].r
      const distSq = dx * dx + dz * dz
      if (distSq >= reach * reach) continue
      const dist = Math.sqrt(distSq) || 1e-6
      const depth = reach - dist
      if (best && depth <= best.depth) continue
      best = {
        nx: dx / dist,
        nz: dz / dist,
        depth,
        px: a[i].x + (dx / dist) * a[i].r,
        pz: a[i].z + (dz / dist) * a[i].r,
      }
    }
  }
  return best
}

const BALL_CIRCLE: Circle[] = [{ x: 0, z: 0, r: BALL_RADIUS }]

function collide(world: World): void {
  const { ball, pins } = world
  const live = pins.filter((pin) => pin.state !== 'gone')

  // The ball meets pins only while it is on the lane surface - not in a gutter,
  // and not still in the air above them.
  if (ball.live && !ball.gutter && ball.y < BALL_RADIUS + 0.15) {
    BALL_CIRCLE[0].x = ball.x
    BALL_CIRCLE[0].z = ball.z
    for (const pin of live) {
      circlesOf(pin, CIRCLES_B)
      const contact = deepest(BALL_CIRCLE, 1, CIRCLES_B, CIRCLES_B.length)
      if (contact) resolve(world, null, pin, contact, BALL_PIN_BOUNCE)
    }
  }

  for (let i = 0; i < live.length; i += 1) {
    circlesOf(live[i], CIRCLES_A)
    for (let j = i + 1; j < live.length; j += 1) {
      circlesOf(live[j], CIRCLES_B)
      const contact = deepest(CIRCLES_A, CIRCLES_A.length, CIRCLES_B, CIRCLES_B.length)
      if (contact) resolve(world, live[i], live[j], contact, PIN_PIN_BOUNCE)
    }
  }
}

/** Only a pin lying down turns when struck; upright ones tip instead. */
function inverseInertia(pin: Pin): number {
  return pin.state === 'down' ? 1 / PIN_INERTIA : 0
}

/**
 * One contact, resolved: push apart, then trade momentum along the normal.
 * `a` null means the ball, which is heavy and does not spin here.
 */
function resolve(world: World, a: Pin | null, b: Pin, contact: Contact, bounce: number): void {
  const ball = world.ball
  const ma = a ? PIN_MASS : BALL_MASS
  const ia = a ? inverseInertia(a) : 0
  const ib = inverseInertia(b)
  const { nx, nz, depth, px, pz } = contact

  const [acx, acz] = a ? centre(a) : [ball.x, ball.z]
  const [bcx, bcz] = centre(b)
  const rax = px - acx
  const raz = pz - acz
  const rbx = px - bcx
  const rbz = pz - bcz
  const crossA = rax * nz - raz * nx
  const crossB = rbx * nz - rbz * nx

  const avx = (a ? a.vx - a.spinV * raz : ball.vx)
  const avz = (a ? a.vz + a.spinV * rax : ball.vz)
  const bvx = b.vx - b.spinV * rbz
  const bvz = b.vz + b.spinV * rbx

  // Separate first, by inverse mass, so nothing stays buried.
  const invA = 1 / ma
  const invB = 1 / PIN_MASS
  const share = depth / (invA + invB)
  if (a) {
    a.x -= nx * share * invA
    a.z -= nz * share * invA
  } else {
    ball.x -= nx * share * invA
    ball.z -= nz * share * invA
  }
  b.x += nx * share * invB
  b.z += nz * share * invB

  const closing = (bvx - avx) * nx + (bvz - avz) * nz
  if (closing >= 0) return

  const impulse =
    (-(1 + bounce) * closing) / (invA + invB + crossA * crossA * ia + crossB * crossB * ib)

  if (a) {
    a.vx -= impulse * nx * invA
    a.vz -= impulse * nz * invA
    a.spinV -= impulse * crossA * ia
    shove(a, -nx, -nz, impulse * invA)
  } else {
    ball.vx -= impulse * nx * invA
    ball.vz -= impulse * nz * invA
  }
  b.vx += impulse * nx * invB
  b.vz += impulse * nz * invB
  b.spinV += impulse * crossB * ib
  shove(b, nx, nz, impulse * invB)

  world.hits.push({ strength: -closing, x: px, z: pz, ball: a == null })
}

/** An upright pin pushed along (nx, nz) by dv starts to lean that way. */
function shove(pin: Pin, nx: number, nz: number, dv: number): void {
  if (pin.state !== 'up' || dv < 0.02) return
  const toward = Math.atan2(nz, nx)
  if (pin.tilt < 0.03) {
    // Barely leaning: it now leans whichever way it was hit hardest.
    if (dv * KICK > Math.abs(pin.tiltV)) {
      pin.heading = toward
      pin.tiltV = Math.abs(pin.tiltV)
    }
    pin.tiltV = Math.min(MAX_TILT_V, pin.tiltV + dv * KICK)
  } else {
    // Already going somewhere: only the part of the shove along that way counts.
    const along = Math.cos(toward - pin.heading)
    pin.tiltV = Math.min(MAX_TILT_V, pin.tiltV + dv * KICK * along)
  }
}
