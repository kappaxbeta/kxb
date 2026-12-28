import { advance, inLane, newWorld, serve, type Happening, type World } from './physics'
import { numeral } from '@kxb/tongue'
import { t } from './german'
import { EXTRA_BALL_PITY, mercy, OUT_OF_MERCY, pityLine } from './pity'
import { BALL_RADIUS, LANE, TARGETS } from './table'

/**
 * A game: three balls, a score, and what the table remembers between hits.
 *
 * The physics (./physics) says what happened; this decides what it is worth
 * and what the glass should say about it. It lives outside React as one
 * mutable object the frame loop ticks, like pity golf's session, and hands
 * the screen a small `View` whenever something a person would read changes.
 *
 * The rules, all of them:
 *
 *  - bumpers 100, slings 30, a new standup letter 500, a new top lane 1,000;
 *  - all three top lanes raise the bonus multiplier (to 5×), and the flippers
 *    move which lanes are lit, so you can steer for the dark one;
 *  - HYPER on the left and WAVE on the right light the sun; the sun, lit, is
 *    HYPERWAVE - 25,000 and thirty seconds of double scoring; unlit it is a
 *    2,500 consolation;
 *  - a drained ball pays its letters as bonus, times the multiplier;
 *  - and a drained ball makes the machine sorry - see ./pity.
 */

export type Phase = 'plunge' | 'play' | 'drained' | 'over'

export type CueName =
  | 'flip'
  | 'pull'
  | 'launch'
  | 'knock'
  | 'bumper'
  | 'sling'
  | 'target'
  | 'word'
  | 'rollover'
  | 'lanes'
  | 'sun'
  | 'eject'
  | 'hyperwave'
  | 'kickback'
  | 'drain'
  | 'save'
  | 'extra'
  | 'over'
  | 'nudge'

export type Cue = { name: CueName; strength: number }

/** A line for the glass: `at` is the game clock when it was said, so a display knows how old it is. */
export type Message = { id: number; text: string; sub: string; at: number }

export type Session = {
  world: World
  carry: number
  /** Game clock, seconds; what every flash is timed against. */
  time: number
  phase: Phase
  phaseTime: number
  ball: number
  balls: number
  score: number
  multiplier: number
  lanes: boolean[]
  /** One per standup, in TARGETS order: HYPER, then WAVE. */
  letters: boolean[]
  sunLit: boolean
  /** Seconds of HYPERWAVE left. */
  hyperwave: number
  pity: number
  extraGiven: boolean
  /** Seconds of ball save left, counting from the moment the ball leaves the lane. */
  save: number
  /** Whether this ball has made it out of the lane yet. */
  launched: boolean
  /** Seconds until a saved ball fires itself, or null. */
  autoLaunch: number | null
  /** How long the ball has sat still somewhere it should not. */
  still: number
  message: Message | null
  /** When each lamp or rubber was last hit, by name: `bumper1`, `target4`, `sun`… */
  flashes: Record<string, number>
  cues: Cue[]
}

export const BALLS = 3

let messageIds = 0

function say(session: Session, text: string, sub = ''): void {
  messageIds += 1
  session.message = { id: messageIds, text, sub, at: session.time }
}

function cue(session: Session, name: CueName, strength = 1): void {
  session.cues.push({ name, strength })
}

function flash(session: Session, key: string): void {
  session.flashes[key] = session.time
}

function add(session: Session, points: number): void {
  session.score += points * (session.hyperwave > 0 ? 2 : 1)
}

/** Put the machine's current kindness onto the table. */
function applyMercy(session: Session): void {
  const kindness = mercy(session.pity)
  session.world.kickbacks = [kindness.kickbacks, kindness.kickbacks]
  session.world.mercy = kindness.post
  for (const flipper of session.world.flippers) flipper.scale = kindness.flippers
}

function nextBall(session: Session): void {
  serve(session.world)
  applyMercy(session)
  session.phase = 'plunge'
  session.phaseTime = 0
  session.launched = false
  session.multiplier = 1
  session.lanes = session.lanes.map(() => false)
  session.still = 0
}

export function newSession(): Session {
  const session: Session = {
    world: newWorld(),
    carry: 0,
    time: 0,
    phase: 'plunge',
    phaseTime: 0,
    ball: 1,
    balls: BALLS,
    score: 0,
    multiplier: 1,
    lanes: [false, false, false],
    letters: TARGETS.map(() => false),
    sunLit: false,
    hyperwave: 0,
    pity: 0,
    extraGiven: false,
    save: 0,
    launched: false,
    autoLaunch: null,
    still: 0,
    message: null,
    flashes: {},
    cues: [],
  }
  nextBall(session)
  return session
}

export function restart(session: Session): void {
  const fresh = newSession()
  Object.assign(session, fresh)
}

const HYPER = TARGETS.map((target, index) => (target.side === 'left' ? index : -1)).filter((index) => index >= 0)
const WAVE = TARGETS.map((target, index) => (target.side === 'right' ? index : -1)).filter((index) => index >= 0)

function letter(session: Session, id: number): void {
  flash(session, `target${id}`)
  if (session.letters[id]) {
    add(session, 50)
    cue(session, 'knock', 0.5)
    return
  }
  session.letters[id] = true
  add(session, 500)
  cue(session, 'target')
  const word = HYPER.includes(id) ? HYPER : WAVE
  if (word.every((index) => session.letters[index])) {
    add(session, 5000)
    cue(session, 'word')
    say(session, word === HYPER ? 'HYPER!' : 'WAVE!', numeral(5000))
  }
  if (!session.sunLit && session.letters.every(Boolean)) {
    session.sunLit = true
    say(session, t('SHOOT THE SUN'), t('HYPERWAVE IS LIT'))
  }
}

function rollover(session: Session, id: number): void {
  flash(session, `rollover${id}`)
  if (session.lanes[id]) {
    add(session, 100)
    return
  }
  session.lanes[id] = true
  add(session, 1000)
  cue(session, 'rollover')
  if (session.lanes.every(Boolean)) {
    session.multiplier = Math.min(5, session.multiplier + 1)
    session.lanes = session.lanes.map(() => false)
    cue(session, 'lanes')
    say(session, `BONUS ${session.multiplier}X`)
  }
}

function sun(session: Session): void {
  flash(session, 'sun')
  if (session.sunLit) {
    session.sunLit = false
    session.hyperwave = 30
    session.letters = session.letters.map(() => false)
    add(session, 25000)
    cue(session, 'hyperwave')
    say(session, 'HYPERWAVE', t('DOUBLE SCORING · 30S'))
    return
  }
  add(session, 2500)
  cue(session, 'sun')
  say(session, t('THE SUN'), numeral(2500))
}

function drain(session: Session): void {
  if (session.save > 0) {
    session.save = 0
    serve(session.world)
    applyMercy(session)
    session.phase = 'plunge'
    session.phaseTime = 0
    session.launched = false
    session.autoLaunch = 0.7
    cue(session, 'save')
    say(session, t('BALL SAVED'), t('THE MACHINE CAUGHT IT'))
    return
  }
  const lit = session.letters.filter(Boolean).length
  const bonus = lit * 1000 * session.multiplier
  session.score += bonus
  session.hyperwave = 0
  session.pity += 1
  session.phase = 'drained'
  session.phaseTime = 0
  cue(session, 'drain')
  say(session, bonus > 0 ? `BONUS ${numeral(bonus)}` : t('DRAINED'), t.any(pityLine(Math.min(session.pity, 2))))
}

/** After the drained pause: another ball, a pitied one, or the end. */
function afterDrain(session: Session): void {
  if (session.ball < session.balls) {
    session.ball += 1
    nextBall(session)
    return
  }
  if (session.pity >= EXTRA_BALL_PITY && !session.extraGiven) {
    session.extraGiven = true
    session.balls += 1
    session.ball += 1
    nextBall(session)
    cue(session, 'extra')
    say(session, t.any(pityLine(EXTRA_BALL_PITY)), t('EXTRA BALL'))
    return
  }
  session.phase = 'over'
  session.phaseTime = 0
  cue(session, 'over')
  say(session, 'GAME OVER', t.any(OUT_OF_MERCY))
}

function happen(session: Session, event: Happening): void {
  switch (event.kind) {
    case 'bumper':
      add(session, 100)
      flash(session, `bumper${event.id}`)
      cue(session, 'bumper', event.strength)
      return
    case 'sling':
      add(session, 30)
      flash(session, `sling${event.id}`)
      cue(session, 'sling', event.strength)
      return
    case 'target':
      letter(session, event.id)
      return
    case 'rollover':
      rollover(session, event.id)
      return
    case 'sun':
      sun(session)
      return
    case 'eject':
      cue(session, 'eject')
      return
    case 'kickback':
      flash(session, `kickback${event.id}`)
      cue(session, 'kickback')
      say(session, 'KICKBACK', t('THE MACHINE IS BEING NICE'))
      return
    case 'launch':
      cue(session, 'launch', event.power)
      return
    case 'drain':
      drain(session)
      return
    default:
      cue(session, 'knock', event.strength)
  }
}

/**
 * If the ball has come to rest with both flippers down, the machine shakes
 * itself. Nothing on this table is flat, so a ball that is still and not
 * cradled is a ball wedged somewhere - and a player cannot nudge a phone.
 */
function unstick(session: Session, dt: number): void {
  const { ball, held, flippers } = session.world
  const cradled = flippers.some((flipper) => flipper.held)
  const resting = Math.hypot(ball.vx, ball.vy) < 0.08 && held == null && !cradled && !inLane(session.world)
  session.still = resting ? session.still + dt : 0
  if (session.still < 2.5) return
  session.still = 0
  ball.vx = (ball.x > 0 ? -1 : 1) * 3
  ball.vy = 6
  cue(session, 'nudge')
  say(session, t('NUDGE'), t('THE MACHINE SHOOK ITSELF'))
}

/** One screen frame. */
export function tick(session: Session, delta: number): void {
  const dt = Math.min(delta, 0.1)
  session.time += dt
  session.phaseTime += dt
  session.hyperwave = Math.max(0, session.hyperwave - dt)

  if (session.phase === 'drained') {
    if (session.phaseTime > 2.4) afterDrain(session)
    return
  }
  if (session.phase === 'over') return

  if (session.autoLaunch != null) {
    session.autoLaunch -= dt
    if (session.autoLaunch <= 0) {
      session.autoLaunch = null
      session.world.plunger.pulling = false
      session.world.plunger.charge = 0.85
    }
  }

  session.carry = advance(session.world, dt, session.carry)
  const events = session.world.events.splice(0)
  for (const event of events) {
    happen(session, event)
    if (session.phase !== 'plunge' && session.phase !== 'play') break
  }
  if (session.phase !== 'plunge' && session.phase !== 'play') return

  if (!session.launched && session.world.ball.x < LANE.inner - BALL_RADIUS) {
    session.launched = true
    session.phase = 'play'
    session.save = mercy(session.pity).save
  }
  if (session.launched) session.save = Math.max(0, session.save - dt)
  unstick(session, dt)
}

/** The button under a thumb went down or up. */
export function setFlipper(session: Session, side: 'left' | 'right', down: boolean): void {
  const flipper = session.world.flippers[side === 'left' ? 0 : 1]
  if (flipper.held === down) return
  flipper.held = down
  if (!down || session.phase === 'over') return
  cue(session, 'flip')
  // Lane change: the lit lanes slide the way you flipped.
  const lanes = session.lanes
  session.lanes = side === 'left' ? [...lanes.slice(1), lanes[0]] : [lanes[lanes.length - 1], ...lanes.slice(0, -1)]
}

export function setPlunger(session: Session, down: boolean): void {
  const plunger = session.world.plunger
  if (plunger.pulling === down) return
  if (down && (!inLane(session.world) || session.autoLaunch != null)) return
  plunger.pulling = down
  if (down) cue(session, 'pull')
}

export function drainCues(session: Session): Cue[] {
  return session.cues.splice(0)
}

/** What the glass and the HUD read. */
export type View = {
  phase: Phase
  ball: number
  balls: number
  score: number
  multiplier: number
  lanes: boolean[]
  letters: boolean[]
  sunLit: boolean
  hyperwave: number
  pity: number
  saving: boolean
  inLane: boolean
  message: Message | null
}

export function view(session: Session): View {
  return {
    phase: session.phase,
    ball: session.ball,
    balls: session.balls,
    score: session.score,
    multiplier: session.multiplier,
    lanes: [...session.lanes],
    letters: [...session.letters],
    sunLit: session.sunLit,
    hyperwave: Math.ceil(session.hyperwave),
    pity: session.pity,
    saving: session.save > 0,
    inLane: session.phase === 'plunge' && inLane(session.world),
    message: session.message,
  }
}

/** A string that changes whenever the View would: the frame loop's cheap "did anything happen". */
export function viewKey(session: Session): string {
  const bits = (list: boolean[]) => list.map((on) => (on ? 1 : 0)).join('')
  return [
    session.phase,
    session.ball,
    session.balls,
    session.score,
    session.multiplier,
    bits(session.lanes),
    bits(session.letters),
    session.sunLit,
    Math.ceil(session.hyperwave),
    session.pity,
    session.save > 0,
    session.phase === 'plunge' && inLane(session.world),
    session.message?.id ?? 0,
  ].join('|')
}
