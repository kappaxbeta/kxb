import { generateCourse } from './generate'
import { t } from './german'
import { HOLES, type Hole, type Point } from './hole'
import { KICKS, launchSpeed, newBall, step, type Ball, type Cup, type Hit } from './physics'
import {
  cupFor,
  GIMME_LINE,
  pityLevel,
  scoreName,
  sorryLine,
  VOID_LINE,
  wantsGimme,
} from './pity'
import { courseCode } from './random'
import { nearestSample } from './shape'

/**
 * One round, as a mutable object the frame loop owns.
 *
 * The physics runs sixty times a second and React should not hear about
 * most of it, so the round lives here, outside React, and the HUD gets a
 * small snapshot (`view`) only when something it shows has changed. The
 * pictures read the session directly every frame.
 *
 * The phases: `aim` (ball still, your turn), `roll`, `fall` (it went into
 * the void; back to where it last stopped, plus a stroke), `gimme` (the cup
 * is on its way to you), `sunk` (a beat to enjoy it) and `done`.
 */

export type Phase = 'aim' | 'roll' | 'fall' | 'gimme' | 'sunk' | 'done'

/** What the input layer is proposing: a direction on the ground and a power 0..1. */
export type Aim = { dx: number; dz: number; power: number; active: boolean }

/** Things that happened this frame and want a sound. */
export type Cue = 'putt' | 'sunk' | 'fall' | 'pity' | 'gimme' | 'hole' | 'done'

export type Session = {
  seed: number
  course: Hole[]
  index: number
  hole: Hole
  ball: Ball
  /** Where the ball last came to rest: where a void-fall puts it back. */
  rest: Point
  /** Where the cup is now - it moves for a gimme. */
  cupAt: Point
  cup: Cup
  /** Where the cup started its walk, for the gimme's tween. */
  cupFrom: Point
  phase: Phase
  /** Seconds in the current phase. */
  phaseTime: number
  /** Game time: the windmills turn on it. */
  time: number
  carry: number
  strokes: number
  card: (number | null)[]
  aim: Aim
  /** Camera heading on the ground; input turns it, a fresh lie resets it. */
  yaw: number
  /** Camera elevation (radians) and distance multiplier, both the player's to change. */
  pitch: number
  zoom: number
  overview: boolean
  message: string
  messageId: number
  hits: Hit[]
  cues: Cue[]
}

/** What the HUD draws. Rebuilt only when it changes. */
export type View = {
  code: string
  hole: number
  par: number
  strokes: number
  pity: number
  phase: Phase
  card: (number | null)[]
  pars: number[]
  message: string
  messageId: number
  overview: boolean
}

const STEP = 1 / 240
const FALL_TIME = 1.1
const GIMME_TIME = 1.5
const SUNK_TIME = 2.6
/** No putt rolls longer than this: whatever it is doing, it has stopped. */
const LONGEST_ROLL = 18

/** The heading from a point toward wherever the fairway goes next. */
export function headingFrom(hole: Hole, at: Point): number {
  const here = nearestSample(hole, at.x, at.z)
  const toCup = Math.hypot(hole.cup.x - at.x, hole.cup.z - at.z)
  const target = toCup < 4 ? hole.cup : hole.path[Math.min(hole.cupAt, here + 18)]
  return Math.atan2(target.z - at.z, target.x - at.x)
}

function say(session: Session, message: string): void {
  session.message = message
  session.messageId += 1
}

function setPhase(session: Session, phase: Phase): void {
  session.phase = phase
  session.phaseTime = 0
}

function startHole(session: Session, index: number): void {
  const hole = session.course[index]
  session.index = index
  session.hole = hole
  session.ball = newBall(hole.tee)
  session.rest = { ...hole.tee }
  session.cupAt = { ...hole.cup }
  session.cupFrom = { ...hole.cup }
  session.cup = cupFor(hole.cup, 0)
  session.strokes = 0
  session.yaw = headingFrom(hole, hole.tee)
  session.aim = { dx: 0, dz: 0, power: 0, active: false }
  setPhase(session, 'aim')
  say(session, t('hole {n} · par {par}', { n: hole.number, par: hole.par }))
  session.cues.push('hole')
}

export function newSession(seed: number): Session {
  const course = generateCourse(seed)
  const session = {
    seed,
    course,
    hits: [],
    cues: [],
    card: Array.from({ length: HOLES }, () => null),
    time: 0,
    carry: 0,
    overview: false,
    pitch: 0.42,
    zoom: 1,
    messageId: 0,
  } as unknown as Session
  startHole(session, 0)
  return session
}

/** Same session object, new round: the frame loop and the pictures keep their reference. */
export function restart(session: Session, seed: number): void {
  if (seed !== session.seed) {
    session.seed = seed
    session.course = generateCourse(seed)
  }
  session.card = Array.from({ length: HOLES }, () => null)
  session.overview = false
  startHole(session, 0)
}

export function view(session: Session): View {
  return {
    code: courseCode(session.seed),
    hole: session.hole.number,
    par: session.hole.par,
    strokes: session.strokes,
    pity: pityLevel(session.strokes, session.hole.par),
    phase: session.phase,
    card: [...session.card],
    pars: session.course.map((hole) => hole.par),
    message: session.message,
    messageId: session.messageId,
    overview: session.overview,
  }
}

/** Hit it. `dx, dz` need not be unit length. Returns false when it is not your turn. */
export function putt(session: Session, dx: number, dz: number, power: number): boolean {
  if (session.phase !== 'aim' || session.ball.moving) return false
  const length = Math.hypot(dx, dz)
  if (length === 0 || power <= 0) return false
  const speed = launchSpeed(power)
  session.ball.vx = (dx / length) * speed
  session.ball.vz = (dz / length) * speed
  session.ball.moving = true
  session.ball.kicks = KICKS
  session.strokes += 1
  session.aim.active = false
  session.overview = false
  setPhase(session, 'roll')
  session.cues.push('putt')
  return true
}

function cameToRest(session: Session): void {
  const { ball, hole } = session
  session.rest = { x: ball.x, z: ball.z }
  const before = session.cup
  const pity = pityLevel(session.strokes, hole.par)
  session.cup = cupFor(session.cupAt, pity)
  session.yaw = headingFrom(hole, ball)
  if (wantsGimme(session.strokes, hole.par)) {
    session.cupFrom = { ...session.cupAt }
    setPhase(session, 'gimme')
    say(session, t(GIMME_LINE))
    session.cues.push('gimme')
    return
  }
  setPhase(session, 'aim')
  if (session.cup.r > before.r) {
    say(session, sorryLine(pity))
    session.cues.push('pity')
  }
}

function sink(session: Session): void {
  session.ball.moving = false
  session.ball.vx = 0
  session.ball.vz = 0
  session.card[session.index] = session.strokes
  setPhase(session, 'sunk')
  say(session, scoreName(session.strokes, session.hole.par))
  session.cues.push('sunk')
}

/**
 * Advance by a frame. Returns true when the HUD's view has changed.
 * Physics runs in fixed steps whatever the frame rate; a long stall (a
 * backgrounded tab) is clipped rather than replayed.
 */
export function tick(session: Session, delta: number): boolean {
  const phase = session.phase
  const messageId = session.messageId
  const strokes = session.strokes
  session.hits.length = 0
  session.phaseTime += delta

  if (session.phase === 'aim' || session.phase === 'roll') {
    session.carry = Math.min(session.carry + delta, 0.1)
    while (session.carry >= STEP) {
      session.carry -= STEP
      session.time += STEP
      const outcome = step(session.hole, session.ball, session.cup, session.time, STEP, session.hits)
      if (session.phase === 'aim') {
        // A windmill can knock a resting ball on; that is not your stroke.
        if (outcome === 'rolling') setPhase(session, 'roll')
        continue
      }
      if (outcome === 'sunk') {
        sink(session)
        break
      }
      if (outcome === 'fell') {
        session.strokes += 1
        session.ball.moving = false
        setPhase(session, 'fall')
        say(session, t(VOID_LINE))
        session.cues.push('fall')
        break
      }
      if (outcome === 'stopped' || (session.phase === 'roll' && session.phaseTime > LONGEST_ROLL)) {
        session.ball.moving = false
        session.ball.vx = 0
        session.ball.vz = 0
        cameToRest(session)
        break
      }
    }
  } else {
    session.time += delta
  }

  if (session.phase === 'fall' && session.phaseTime > FALL_TIME) {
    session.ball = newBall(session.rest)
    cameToRest(session)
  }

  if (session.phase === 'gimme') {
    const t = Math.min(1, session.phaseTime / GIMME_TIME)
    const ease = t * t * (3 - 2 * t)
    session.cupAt.x = session.cupFrom.x + (session.ball.x - session.cupFrom.x) * ease
    session.cupAt.z = session.cupFrom.z + (session.ball.z - session.cupFrom.z) * ease
    session.cup = cupFor(session.cupAt, pityLevel(session.strokes, session.hole.par))
    if (t >= 1) {
      session.strokes += 1
      sink(session)
    }
  }

  if (session.phase === 'sunk' && session.phaseTime > SUNK_TIME) {
    if (session.index + 1 < session.course.length) startHole(session, session.index + 1)
    else {
      setPhase(session, 'done')
      say(session, t('round over'))
      session.cues.push('done')
    }
  }

  return session.phase !== phase || session.messageId !== messageId || session.strokes !== strokes
}

/** This frame's cues, handed over once: the sound plays each exactly one time. */
export function drainCues(session: Session): Cue[] {
  return session.cues.splice(0)
}

export function toggleOverview(session: Session): void {
  session.overview = !session.overview
}
