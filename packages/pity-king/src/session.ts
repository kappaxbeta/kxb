import { generateRound, TOWERS } from './generate'
import type { Said } from './german'
import { BONUS_STEP, clearName, GIMME_AT, GIMME_LINE, mercy, POINTS, sorryLine } from './pity'
import { seeded, towerCode, type Random } from './random'
import { stepRing, throwRing, type Ring } from './rings'
import { newRunner, stepRunner, type Buttons, type Runner } from './runner'
import { ledgeOf, RING_RADIUS, RUNNER_HALF, RUNNER_HEIGHT, type Tower } from './tower'

/**
 * One round of three towers, outside React.
 *
 * Everything that moves lives in this one mutable object and is advanced by
 * `tick` once a frame: the runner (./runner), the rings (./rings), the king's
 * throwing clock, the prism, the bonus counting down, and the phases between -
 * playing, a fall, the crown coming to you, a tower cleared, the round done.
 *
 * The pictures read it directly every frame; React only hears about it through
 * `view`, a small copy for the HUD, and `stamp`, which moves whenever that copy
 * would come out different - so the HUD re-renders on a point scored, not on
 * every frame.
 *
 * What the speakers and the sparks should do is queued as cues and bursts and
 * drained by whoever draws or plays them.
 */

export type Phase = 'play' | 'fallen' | 'gimme' | 'clear' | 'done'

export type Cue =
  | 'jump'
  | 'land'
  | 'over'
  | 'throw'
  | 'fall'
  | 'pity'
  | 'gimme'
  | 'prism'
  | 'smash'
  | 'clear'
  | 'done'

export type Burst = { x: number; y: number; kind: 'fall' | 'smash' | 'prism' | 'crown' }

export type TowerResult = { falls: number; points: number; name: Said }

/** How long the prism lasts once picked up. */
export const PRISM_SECONDS = 7

const FALLEN_SECONDS = 1.6
const GIMME_SECONDS = 2.8
const CLEAR_SECONDS = 2.8

export type Session = {
  seed: number
  towers: Tower[]
  towerIndex: number
  tower: Tower
  runner: Runner
  rings: Ring[]
  nextRing: number
  random: Random
  /** Seconds until the next throw, and since the last (the king's arms read it). */
  throwIn: number
  sinceThrow: number
  /** Seconds of prism left, and whether this tower's prism is still floating. */
  prism: number
  prismWaiting: boolean
  score: number
  /** Points scored on this tower, before its bonus. */
  towerPoints: number
  bonus: number
  bonusClock: number
  /** Falls on this tower. */
  falls: number
  card: TowerResult[]
  phase: Phase
  phaseTime: number
  /** Where the crown is while it comes to you, for the picture. */
  crownAt: { x: number; y: number }
  message: string
  messageId: number
  cues: Cue[]
  bursts: Burst[]
  stamp: number
}

function setMessage(session: Session, text: Said): void {
  session.message = text
  session.messageId += 1
}

function enterTower(session: Session, index: number): void {
  const tower = session.towers[index]
  session.towerIndex = index
  session.tower = tower
  session.falls = 0
  session.towerPoints = 0
  session.prismWaiting = true
  session.crownAt = { ...tower.crown }
  respawn(session)
}

function respawn(session: Session): void {
  session.runner = newRunner(session.tower)
  session.rings = []
  session.throwIn = 1.2
  session.sinceThrow = 9
  session.prism = 0
  session.bonus = POINTS.bonus
  session.bonusClock = 0
  session.phase = 'play'
  session.phaseTime = 0
}

export function newSession(seed: number): Session {
  const towers = generateRound(seed)
  const session = {
    seed,
    towers,
    tower: towers[0],
    random: seeded(seed ^ 0x7a1e5),
    nextRing: 1,
    score: 0,
    card: [],
    message: '',
    messageId: 0,
    cues: [],
    bursts: [],
    stamp: 0,
  } as unknown as Session
  enterTower(session, 0)
  return session
}

/** A fresh round on these (or other) towers, in the same object the pictures hold. */
export function restart(session: Session, seed: number): void {
  const fresh = newSession(seed)
  Object.assign(session, fresh)
  session.stamp += 1
}

function touches(runner: Runner, ring: Ring): boolean {
  const cx = Math.max(runner.x - RUNNER_HALF, Math.min(ring.x, runner.x + RUNNER_HALF))
  const cy = Math.max(runner.y, Math.min(ring.y, runner.y + RUNNER_HEIGHT * 0.9))
  const reach = RING_RADIUS * 0.82
  return (ring.x - cx) ** 2 + (ring.y - cy) ** 2 < reach * reach
}

function fall(session: Session): void {
  session.phase = 'fallen'
  session.phaseTime = 0
  session.falls += 1
  session.cues.push('fall')
  session.bursts.push({ x: session.runner.x, y: session.runner.y + 0.5, kind: 'fall' })
  const sorry = sorryLine(session.falls)
  if (sorry && session.falls < GIMME_AT) {
    setMessage(session, sorry)
    session.cues.push('pity')
  }
}

function clear(session: Session, gimme: boolean): void {
  const bonus = gimme ? 0 : session.bonus
  session.score += bonus
  session.card.push({
    falls: session.falls,
    points: session.towerPoints + bonus,
    name: clearName(session.falls, gimme),
  })
  session.phase = 'clear'
  session.phaseTime = 0
  session.cues.push('clear')
  session.bursts.push({ x: session.crownAt.x, y: session.crownAt.y + 0.6, kind: 'crown' })
  setMessage(session, clearName(session.falls, gimme))
}

function score(session: Session, points: number): void {
  session.score += points
  session.towerPoints += points
}

function play(session: Session, buttons: Buttons, dt: number): void {
  const { tower, runner } = session
  const terms = mercy(session.towerIndex, session.falls)

  const step = stepRunner(runner, tower, buttons, dt, terms)
  buttons.jump = false
  if (step === 'jumped') session.cues.push('jump')
  if (step === 'landed') session.cues.push('land')
  if (step === 'fell') {
    fall(session)
    return
  }

  // The king's arm.
  session.sinceThrow += dt
  session.throwIn -= dt
  if (session.throwIn <= 0) {
    session.rings.push(throwRing(session.nextRing, tower))
    session.nextRing += 1
    session.sinceThrow = 0
    session.throwIn = terms.throwEvery * (0.7 + session.random() * 0.65)
    session.cues.push('throw')
  }

  session.rings = session.rings.filter((ring) =>
    stepRing(ring, tower, terms.ringSpeed, terms.ladderChance, session.random, dt),
  )

  // The prism.
  if (session.prismWaiting) {
    const dx = runner.x - tower.prism.x
    const dy = runner.y + 0.5 - tower.prism.y
    if (dx * dx + dy * dy < 0.5) {
      session.prismWaiting = false
      session.prism = PRISM_SECONDS
      score(session, POINTS.prism)
      session.cues.push('prism')
      session.bursts.push({ x: tower.prism.x, y: tower.prism.y, kind: 'prism' })
      setMessage(session, 'PRISM! rings break on you')
      session.stamp += 1
    }
  }
  if (session.prism > 0) {
    session.prism = Math.max(0, session.prism - dt)
    if (session.prism === 0) session.stamp += 1
  }

  for (const ring of session.rings) {
    if (touches(runner, ring)) {
      if (session.prism > 0) {
        session.bursts.push({ x: ring.x, y: ring.y, kind: 'smash' })
        ring.y = -100
        score(session, POINTS.smash)
        session.cues.push('smash')
        session.stamp += 1
        continue
      }
      runner.state = 'dead'
      fall(session)
      return
    }
    // Over it: in the air, directly above, and not yet counted.
    if (
      !ring.cleared &&
      runner.state === 'air' &&
      Math.abs(runner.x - ring.x) < 0.35 &&
      runner.y > ring.y + RING_RADIUS * 0.6
    ) {
      ring.cleared = true
      score(session, POINTS.over)
      session.cues.push('over')
      session.stamp += 1
    }
  }
  session.rings = session.rings.filter((ring) => ring.y > -50)

  // The bonus drains while you climb.
  session.bonusClock += dt
  if (session.bonusClock >= BONUS_STEP) {
    session.bonusClock -= BONUS_STEP
    session.bonus = Math.max(0, session.bonus - POINTS.bonusTick)
    session.stamp += 1
  }

  // The crown.
  const ledge = ledgeOf(tower)
  if (runner.state === 'ground' && runner.girder === ledge.index && Math.abs(runner.x - tower.crown.x) < 0.55) {
    clear(session, false)
  }
}

/** Advance the round. Returns true when the HUD's view of it changed. */
export function tick(session: Session, buttons: Buttons, dt: number): boolean {
  const before = session.stamp
  const phase = session.phase
  session.phaseTime += dt

  if (session.phase === 'play') {
    play(session, buttons, dt)
  } else {
    buttons.jump = false
    if (session.phase === 'fallen') {
      // The rings keep rolling while you are a cloud of sparks; nothing new is thrown.
      const terms = mercy(session.towerIndex, session.falls)
      session.rings = session.rings.filter((ring) =>
        stepRing(ring, session.tower, terms.ringSpeed, terms.ladderChance, session.random, dt),
      )
      if (session.phaseTime >= FALLEN_SECONDS) {
        if (session.falls >= GIMME_AT) {
          respawn(session)
          session.phase = 'gimme'
          session.rings = []
          setMessage(session, GIMME_LINE)
          session.cues.push('gimme')
        } else {
          respawn(session)
        }
      }
    } else if (session.phase === 'gimme') {
      // The crown drifts down from its ledge to the runner's head.
      const t = Math.min(1, session.phaseTime / GIMME_SECONDS)
      const ease = t * t * (3 - 2 * t)
      const { crown } = session.tower
      const { runner } = session
      session.crownAt = {
        x: crown.x + (runner.x - crown.x) * ease,
        y: crown.y + (runner.y + RUNNER_HEIGHT + 0.2 - crown.y) * ease + Math.sin(t * Math.PI) * 1.5,
      }
      if (t >= 1) clear(session, true)
    } else if (session.phase === 'clear' && session.phaseTime >= CLEAR_SECONDS) {
      if (session.towerIndex + 1 < TOWERS) {
        enterTower(session, session.towerIndex + 1)
      } else {
        session.phase = 'done'
        session.phaseTime = 0
        session.cues.push('done')
      }
    }
  }

  if (session.phase !== phase) session.stamp += 1
  return session.stamp !== before
}

export function drainCues(session: Session): Cue[] {
  const cues = session.cues
  session.cues = []
  return cues
}

export function drainBursts(session: Session): Burst[] {
  const bursts = session.bursts
  session.bursts = []
  return bursts
}

/** What the HUD and the card draw from. */
export type View = {
  code: string
  tower: number
  towers: number
  score: number
  bonus: number
  falls: number
  prism: boolean
  phase: Phase
  message: string
  messageId: number
  card: TowerResult[]
  /** The runner has not yet moved on the first tower: show the controls. */
  fresh: boolean
}

export function view(session: Session): View {
  return {
    code: towerCode(session.seed),
    tower: session.towerIndex + 1,
    towers: TOWERS,
    score: session.score,
    bonus: session.bonus,
    falls: session.falls,
    prism: session.prism > 0,
    phase: session.phase,
    message: session.message,
    messageId: session.messageId,
    card: [...session.card],
    fresh: session.towerIndex === 0 && session.falls === 0 && session.runner.stride === 0,
  }
}
