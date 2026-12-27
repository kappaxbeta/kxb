import { makeBall, makePin, type Pin } from './bodies'
import { AIM_LIMIT, APPROACH_Y, DECK, PIN_STEP, PIT, RACK } from './lane'
import { makeWorld, quiet, step, type World } from './physics'
import { progress, settledScore } from './score'

/**
 * A game of ten frames, as a small machine.
 *
 *   aim -> rolling -> sweep -> aim ... -> over
 *
 * The physics knows nothing about frames, and the scoring knows nothing about
 * pins; this is the one place that watches the deck go quiet, counts what fell,
 * appends it to the rolls and asks ./score what the pinsetter should do next.
 *
 * And the pity. A gutter ball puts the bumpers up for the next ball - not for
 * the frame, not for the game, just the one - so the worst shot in the game is
 * also the one that buys you a free try.
 */

export type Phase = 'aim' | 'rolling' | 'sweep' | 'over'

export type Outcome = 'strike' | 'spare' | 'split' | 'gutter' | 'zero' | 'nine' | 'pins'

export type GameEvent =
  | { type: 'throw' }
  | { type: 'result'; pins: number; outcome: Outcome; streak: number; split: number[] }
  | { type: 'ready' }
  | { type: 'over'; score: number }

export interface Aim {
  x: number
  /** Radians off straight, positive to the right. */
  angle: number
  spin: number
  /** 0 to 1, only while a key is held. */
  power: number
  charging: boolean
}

export interface Throw {
  x: number
  angle: number
  /** Lane widths per second. */
  speed: number
  spin: number
}

export interface Game {
  world: World
  rolls: number[]
  phase: Phase
  /** Seconds spent in the current phase. */
  t: number
  aim: Aim
  streak: number
  /** Bumpers up for the ball after this one. */
  pityNext: boolean
  /** When the ball reached the pin deck, in phase time. */
  deckAt: number | null
  /** The pins left standing by the last ball, as counted - what gets re-spotted. */
  keep: Pin[]
}

/** How long the sweep takes, and when in it the deck is cleared and reset. */
export const SWEEP = { clear: 0.95, end: 1.55 }

export const MAX_ANGLE = 0.14
export const MIN_SPEED = 1.3
export const MAX_SPEED = 4.4

export function newGame(): Game {
  return {
    world: makeWorld(),
    rolls: [],
    phase: 'aim',
    t: 0,
    aim: { x: 0, angle: 0, spin: 0, power: 0, charging: false },
    streak: 0,
    pityNext: false,
    deckAt: null,
    keep: [],
  }
}

export function throwBall(g: Game, t: Throw): boolean {
  if (g.phase !== 'aim') return false
  const ball = g.world.ball
  const angle = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, t.angle))
  const speed = Math.max(MIN_SPEED, Math.min(MAX_SPEED, t.speed))
  ball.x = Math.max(-AIM_LIMIT, Math.min(AIM_LIMIT, t.x))
  ball.y = APPROACH_Y
  ball.vx = Math.sin(angle) * speed
  ball.vy = Math.cos(angle) * speed
  ball.spin = Math.max(-1, Math.min(1, t.spin))
  g.aim.charging = false
  g.aim.power = 0
  g.phase = 'rolling'
  g.t = 0
  g.deckAt = null
  return true
}

/**
 * A split: the head pin gone, and what is left in more than one clump with
 * clear deck between them. Adjacent means a pin's width of daylight or less,
 * which is the bowler's definition near enough to name a 7-10 a 7-10.
 */
function splitOf(standing: Pin[]): number[] {
  if (standing.length < 2 || standing.some(p => p.spot.n === 1)) return []
  const group = new Map<Pin, number>()
  let groups = 0
  for (const start of standing) {
    if (group.has(start)) continue
    groups++
    const queue = [start]
    group.set(start, groups)
    while (queue.length) {
      const p = queue.pop()!
      for (const q of standing) {
        if (group.has(q)) continue
        if (Math.hypot(p.spot.x - q.spot.x, p.spot.y - q.spot.y) < PIN_STEP * 1.05) {
          group.set(q, groups)
          queue.push(q)
        }
      }
    }
  }
  return groups > 1 ? standing.map(p => p.spot.n).sort((a, b) => a - b) : []
}

function settle(g: Game): GameEvent[] {
  const before = progress(g.rolls)
  const standing = g.world.pins.filter(p => p.standing && !p.gone)
  const knocked = g.world.pins.length - standing.length
  const gutter = g.world.ball.gutter !== 0
  const split = before.fresh ? splitOf(standing) : []

  let outcome: Outcome
  if (before.fresh && knocked === 10) outcome = 'strike'
  else if (!before.fresh && standing.length === 0) outcome = 'spare'
  else if (gutter && knocked === 0) outcome = 'gutter'
  else if (knocked === 0) outcome = 'zero'
  else if (split.length) outcome = 'split'
  else if (before.fresh && knocked === 9) outcome = 'nine'
  else outcome = 'pins'

  g.rolls.push(knocked)
  g.streak = outcome === 'strike' ? g.streak + 1 : 0
  g.pityNext = outcome === 'gutter'
  g.keep = standing
  g.world.lifted = true
  g.phase = 'sweep'
  g.t = 0
  return [{ type: 'result', pins: knocked, outcome, streak: g.streak, split }]
}

/** Mid-sweep: take the fallen pins away, and set the next rack. */
function reset(g: Game) {
  const next = progress(g.rolls)
  const w = g.world
  w.pins = next.fresh || next.over
    ? RACK.map(makePin)
    : g.keep.map(p => makePin(p.spot))
  w.ball = makeBall(g.aim.x, APPROACH_Y)
  w.bumpers = g.pityNext
}

export function tick(g: Game, dt: number): GameEvent[] {
  g.t += dt
  const w = g.world
  const events: GameEvent[] = []

  if (g.phase === 'aim') {
    w.ball.x = g.aim.x
    w.ball.y = APPROACH_Y
    if (g.aim.charging) g.aim.power = 1 - Math.abs(((g.t * 0.9) % 2) - 1)
    step(w, dt)
    return events
  }

  if (g.phase === 'rolling') {
    step(w, dt)
    if (g.deckAt === null && (w.ball.gone || w.ball.y > DECK)) g.deckAt = g.t
    const done = w.ball.gone || w.ball.y > PIT
    const stalled = Math.hypot(w.ball.vx, w.ball.vy) < 0.15
    const since = g.deckAt === null ? 0 : g.t - g.deckAt
    if (((done || stalled) && quiet(w) && since > 0.7) || since > 3.5 || g.t > 10) {
      events.push(...settle(g))
    }
    return events
  }

  if (g.phase === 'sweep') {
    const was = g.t - dt
    step(w, dt)
    // The rake: from the front of the deck to the pit, pushing down pins.
    const rake = rakeY(g.t)
    if (rake !== null) {
      for (const p of w.pins) {
        if (p.standing || p.gone || p.y > rake + 0.1) continue
        p.y = rake + 0.1
        p.vy = Math.max(p.vy, 1.5)
      }
    }
    if (was < SWEEP.clear && g.t >= SWEEP.clear) reset(g)
    if (g.t >= SWEEP.end) {
      const next = progress(g.rolls)
      g.t = 0
      w.lifted = false
      if (next.over) {
        g.phase = 'over'
        events.push({ type: 'over', score: settledScore(g.rolls) })
      } else {
        g.phase = 'aim'
        events.push({ type: 'ready' })
      }
    }
  }

  if (g.phase === 'over') step(w, dt)
  return events
}

/** Where the rake is during the sweep, or null when it is up out of the way. */
export function rakeY(t: number): number | null {
  if (t < 0.35 || t > SWEEP.clear) return null
  const k = (t - 0.35) / (SWEEP.clear - 0.35)
  return DECK - 0.1 + (PIT - DECK + 0.1) * k * k * (3 - 2 * k)
}

/**
 * How lifted the standing pins are while the deck is swept: 0 on the deck,
 * 1 up in the machine.
 */
export function liftOf(g: Game): number {
  if (g.phase !== 'sweep') return 0
  const t = g.t
  if (t < 0.15) return 0
  if (t < 0.35) return (t - 0.15) / 0.2
  if (t < SWEEP.clear + 0.05) return 1
  if (t < SWEEP.clear + 0.4) return 1 - (t - SWEEP.clear - 0.05) / 0.35
  return 0
}
