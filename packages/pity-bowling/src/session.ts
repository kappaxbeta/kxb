import { newGame, nextBall, returned, scoreBall, type Game } from './game'
import { BALL_RADIUS, LANE_HALF } from './lane'
import {
  keepStanding,
  newBall,
  newWorld,
  quiet,
  rackAll,
  release,
  standing,
  step,
  type Launch,
  type World,
} from './physics'
import { position } from './score'

/**
 * One game in progress: the lane, the sheet, and the clock that joins them.
 *
 * This is the only mutable object in the game, and it is mutated only by the
 * functions in this file. The scene reads it every frame - the ball, the pins,
 * the camera all draw straight from `world` - and React hears about it only
 * when a ball is *decided*, through the `Game` each of these hands back. So
 * sixty frames a second of pins tumbling costs no re-renders, and the
 * scoreboard redraws exactly once per ball.
 *
 * Every mutator is a plain function at module level taking the session as an
 * argument, rather than a method or a closure in a component: the React
 * compiler's lint treats a state object written to from inside a component as
 * a bug, and it is right to, but it cannot see in here.
 */

export type Session = {
  world: World
  game: Game
  /** Seconds since the ball left the hand. */
  sinceRelease: number
  /** How long everything has been still, to call the count. */
  stillFor: number
  /** Seconds into the sweep animation. */
  sweepFor: number
  /** Pins facing the ball in play, for telling a spare from a count. */
  facing: number
  /** Where the ball waits on the foul line, on a screen. */
  aimX: number
  /** Hook for a keyboard throw, −1..1. */
  keySpin: number
  /** Physics time owed to the next frame - we step at a fixed 240 Hz. */
  owed: number
  /** In a headset the ball waits on its stand instead of on the foul line. */
  vr: boolean
  /** In somebody's hand, and so not the simulation's to move. */
  held: boolean
}

const DT = 1 / 240
/** Still for this long, and the count is called. */
const SETTLE = 0.6
/** And regardless of how still, after this. A pin rocking forever is a bug, not drama. */
const GIVE_UP = 9
/** How long the pinsetter takes to sweep and reset. */
export const SWEEP = 1.6

/** Where the ball waits for a hand in VR: on a stand at your right hip. */
export const STAND = { x: LANE_HALF + 0.32, y: 0.95, z: 0.9 }

export function newSession(): Session {
  return {
    world: newWorld(),
    game: newGame(),
    sinceRelease: 0,
    stillFor: 0,
    sweepFor: 0,
    facing: 10,
    aimX: 0,
    keySpin: 0,
    owed: 0,
    vr: false,
    held: false,
  }
}

/** Put the ball back where it waits. */
export function park(session: Session): void {
  const ball = newBall()
  if (session.vr) {
    ball.x = STAND.x
    ball.y = STAND.y
    ball.z = STAND.z
  } else {
    ball.x = session.aimX
  }
  session.world.ball = ball
  session.held = false
}

/** Slide the waiting ball along the foul line. */
export function aim(session: Session, x: number): void {
  session.aimX = Math.max(-LANE_HALF + BALL_RADIUS, Math.min(LANE_HALF - BALL_RADIUS, x))
  if (session.game.phase === 'ready' && !session.vr) session.world.ball.x = session.aimX
}

export function setKeySpin(session: Session, spin: number): void {
  session.keySpin = Math.max(-1, Math.min(1, spin))
}

/** Into the headset or out of it: the ball moves to wherever it now waits. */
export function setVr(session: Session, vr: boolean): void {
  session.vr = vr
  if (session.game.phase === 'ready') park(session)
}

/** Pick the waiting ball up. Only while waiting, only once. */
export function grab(session: Session): boolean {
  if (session.game.phase !== 'ready' || session.held) return false
  session.held = true
  return true
}

/** Move a held ball with the hand holding it. */
export function carry(session: Session, x: number, y: number, z: number): void {
  if (!session.held) return
  const ball = session.world.ball
  ball.x = x
  ball.y = y
  ball.z = z
  ball.vx = ball.vy = ball.vz = 0
}

/** Let it go. Returns the game so React can see the phase change. */
export function bowl(session: Session, launch: Launch): Game | null {
  if (session.game.phase !== 'ready') return null
  session.held = false
  session.facing = session.world.pins.filter(standing).length
  session.world.bumpers = session.game.pity
  release(session.world, launch)
  session.sinceRelease = 0
  session.stillFor = 0
  session.game = { ...session.game, phase: 'rolling' }
  return session.game
}

/**
 * Advance the lane by a frame. Returns the game when something was decided -
 * a ball counted, a sweep finished - and null on every other frame.
 */
export function tick(session: Session, delta: number): Game | null {
  const { game, world } = session
  world.hits.length = 0

  if (game.phase === 'sweep') {
    session.sweepFor += delta
    if (session.sweepFor < SWEEP) return null
    if (position(game.rolls).fresh) rackAll(world)
    else keepStanding(world)
    session.game = nextBall(game)
    park(session)
    return session.game
  }

  if (game.phase !== 'rolling') return null

  // A dropped frame should not become a tunnelling ball, so the most a frame
  // may owe is a twentieth of a second; past that the game just runs slow.
  session.owed = Math.min(session.owed + delta, 0.05)
  while (session.owed >= DT) {
    step(world, DT)
    session.owed -= DT
  }
  session.sinceRelease += delta

  // Picked up and dropped behind the line: hand it back, no harm done.
  if (!world.ball.live && !world.ball.crossed) {
    session.game = returned(game)
    park(session)
    return session.game
  }

  session.stillFor = quiet(world) ? session.stillFor + delta : 0
  if (session.stillFor < SETTLE && session.sinceRelease < GIVE_UP) return null

  const left = world.pins.filter(standing).length
  session.game = scoreBall(game, session.facing - left, session.facing)
  session.sweepFor = 0
  return session.game
}

/** From the top. */
export function restart(session: Session): Game {
  session.world = newWorld()
  session.game = newGame()
  session.owed = 0
  park(session)
  return session.game
}
