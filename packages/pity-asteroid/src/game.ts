import { distance, wrap, type Field } from './field'
import { hasShield, pityLevel, saucerPatience, warpTries, waveShield } from './pity'
import { seeded, type Random } from './random'
import { breakRock, driftRocks, hitRadius, newWave, POINTS, WEIGHT, type Rock, type Size } from './rocks'
import { flySaucer, newSaucer, saucerPoints, saucerRadius, saucerShot, type Saucer } from './saucer'
import { flyShip, newShip, SHIP_NOSE, SHIP_R, type Controls, type Ship } from './ship'
import { moveShots, SHOT_LIFE, SHOT_R, SHOT_SPEED, type Shot } from './shots'

/**
 * The game, with no screen attached.
 *
 * `tick` takes the time that passed and what the hands are doing, moves
 * everything, and returns what happened as events - a rock broken, a ship
 * lost - for whoever is listening to turn into sound and sparks. It never
 * draws and never reads the clock, so ./game.test.ts can play whole games in
 * a loop. The parts that move live in their own files; what is here is who
 * hit whom, and what that costs.
 *
 * Phases: `playing`; `dying` (the ship is gone, the rocks drift on);
 * `clearing` (the wave is beaten, the next is on its way); `over`.
 */

export type Phase = 'playing' | 'dying' | 'clearing' | 'over'

export interface Game {
  rng: Random
  field: Field
  phase: Phase
  /** Seconds left in `dying` or `clearing`. */
  timer: number
  wave: number
  score: number
  lives: number
  deaths: number
  ship: Ship
  rocks: Rock[]
  shots: Shot[]
  saucer: Saucer | null
  saucerWait: number
  /** The heartbeat: seconds to the next one, and how many there have been. */
  beatWait: number
  beats: number
  /** Score at which the next spare ship is handed over. */
  nextSpare: number
  /** Which spare that will be: the first, the second... */
  spares: number
  /** Ids handed out so far. */
  ids: number
}

export type GameEvent =
  | { type: 'fire'; x: number; y: number }
  | { type: 'break'; x: number; y: number; size: Size; points: number; rock: Rock }
  | { type: 'beat'; beat: number; urgency: number }
  | { type: 'saucer-in'; small: boolean }
  | { type: 'saucer-out' }
  | { type: 'saucer-fire' }
  | { type: 'saucer-hit'; x: number; y: number; points: number }
  | { type: 'warp'; from: { x: number; y: number }; to: { x: number; y: number } }
  | { type: 'pop'; x: number; y: number }
  | { type: 'lost'; x: number; y: number; angle: number; pity: number; lives: number }
  | { type: 'respawn'; x: number; y: number }
  | { type: 'cleared'; wave: number }
  | { type: 'wave'; wave: number }
  | { type: 'spare'; lives: number }
  | { type: 'score'; score: number }
  | { type: 'over'; score: number; wave: number; pity: number }

export const START_LIVES = 3
const MAX_LIVES = 6
/**
 * The first spare ship comes at this score, and each one after costs this much
 * more than the last: a late wave is worth so many points that a flat price
 * would hand out a ship a minute.
 */
const SPARE_STEP = 6000
const COOLDOWN = 0.17
const MAX_SHOTS = 4
const WARP_WAIT = 2.5
const DYING = 1.8
const CLEARING = 2
/** Nothing can touch a new ship for this long. */
const SAFE_START = 2.4
/** Nor one whose bubble just popped, long enough to get out of there. */
const SAFE_POP = 1.3
/** The longest step the rules take at once: a shot must not hop over a small rock. */
const STEP = 1 / 60

export const pityOf = (g: Game) => pityLevel(g.deaths)

export function newGame(seed: number, field: Field): Game {
  const g: Game = {
    rng: seeded(seed),
    field,
    phase: 'playing',
    timer: 0,
    wave: 1,
    score: 0,
    lives: START_LIVES,
    deaths: 0,
    ship: newShip(field),
    rocks: [],
    shots: [],
    saucer: null,
    saucerWait: 0,
    beatWait: 1,
    beats: 0,
    nextSpare: SPARE_STEP,
    spares: 1,
    ids: 0,
  }
  g.rocks = newWave(g.rng, field, 1, g.ship, () => ++g.ids)
  g.saucerWait = nextSaucerWait(g)
  return g
}

/** The screen changed shape: everything keeps its place on the new sheet. */
export function refit(g: Game, field: Field) {
  const kx = field.w / g.field.w
  const ky = field.h / g.field.h
  for (const thing of [g.ship, ...g.rocks, ...g.shots, ...(g.saucer ? [g.saucer] : [])]) {
    thing.x *= kx
    thing.y *= ky
  }
  g.field = field
}

const nextSaucerWait = (g: Game) => 13 + g.rng() * 10

function add(g: Game, points: number, out: GameEvent[]) {
  g.score += points
  out.push({ type: 'score', score: g.score })
  while (g.score >= g.nextSpare) {
    g.spares++
    g.nextSpare += SPARE_STEP * g.spares
    if (g.lives < MAX_LIVES) {
      g.lives++
      out.push({ type: 'spare', lives: g.lives })
    }
  }
}

function fire(g: Game, out: GameEvent[]) {
  const s = g.ship
  if (s.cooldown > 0 || g.shots.filter(shot => !shot.theirs).length >= MAX_SHOTS) return
  s.cooldown = COOLDOWN
  const x = wrap(s.x + Math.cos(s.angle) * SHIP_NOSE, g.field.w)
  const y = wrap(s.y + Math.sin(s.angle) * SHIP_NOSE, g.field.h)
  // Half the ship's own speed: enough to lead a target on the move, not enough to outrun your own shots.
  g.shots.push({
    x,
    y,
    vx: Math.cos(s.angle) * SHOT_SPEED + s.vx * 0.5,
    vy: Math.sin(s.angle) * SHOT_SPEED + s.vy * 0.5,
    life: SHOT_LIFE,
    theirs: false,
  })
  out.push({ type: 'fire', x, y })
}

/** Somewhere else, now. With no pity it is one roll of the dice; with some, the roomiest of a few. */
function warp(g: Game, out: GameEvent[]) {
  const s = g.ship
  if (s.warpWait > 0) return
  const from = { x: s.x, y: s.y }
  const room = (p: { x: number; y: number }) =>
    Math.min(Infinity, ...g.rocks.map(r => distance(g.field, p, r) - hitRadius(r.size)))
  let to = { x: g.rng() * g.field.w, y: g.rng() * g.field.h }
  for (let i = 1; i < warpTries(pityOf(g)); i++) {
    const other = { x: g.rng() * g.field.w, y: g.rng() * g.field.h }
    if (room(other) > room(to)) to = other
  }
  Object.assign(s, to, { vx: 0, vy: 0, warpWait: WARP_WAIT })
  out.push({ type: 'warp', from, to })
}

/** A rock comes apart. Worth something only if you shot it. */
function smash(g: Game, rock: Rock, points: number, out: GameEvent[]) {
  g.rocks = g.rocks.filter(r => r !== rock)
  g.rocks.push(...breakRock(g.rng, rock, g.wave, () => ++g.ids))
  out.push({ type: 'break', x: rock.x, y: rock.y, size: rock.size, points, rock })
  if (points > 0) add(g, points, out)
}

function hitThings(g: Game, out: GameEvent[]) {
  for (const shot of g.shots) {
    if (shot.theirs || shot.life <= 0) continue
    const rock = g.rocks.find(r => distance(g.field, shot, r) <= hitRadius(r.size) + SHOT_R)
    if (rock) {
      shot.life = 0
      smash(g, rock, POINTS[rock.size], out)
      continue
    }
    const ufo = g.saucer
    if (ufo && distance(g.field, shot, ufo) <= saucerRadius(ufo.small) + SHOT_R) {
      shot.life = 0
      const points = saucerPoints(ufo.small)
      dropSaucer(g)
      out.push({ type: 'saucer-hit', x: ufo.x, y: ufo.y, points })
      add(g, points, out)
    }
  }
  g.shots = g.shots.filter(s => s.life > 0)
}

/** Whatever is touching the ship: a rock, the saucer, or something it fired. */
function hitShip(g: Game, out: GameEvent[]) {
  const s = g.ship
  if (s.safe > 0) return
  const rock = g.rocks.find(r => distance(g.field, s, r) <= hitRadius(r.size) + SHIP_R)
  const shot = g.shots.find(b => b.theirs && distance(g.field, s, b) <= SHIP_R + SHOT_R)
  const ufo = g.saucer && distance(g.field, s, g.saucer) <= saucerRadius(g.saucer.small) + SHIP_R ? g.saucer : null
  if (!rock && !shot && !ufo) return

  if (rock) smash(g, rock, 0, out)
  if (shot) g.shots = g.shots.filter(b => b !== shot)
  if (ufo) {
    dropSaucer(g)
    out.push({ type: 'saucer-hit', x: ufo.x, y: ufo.y, points: 0 })
  }
  if (s.bubble) {
    s.bubble = false
    s.safe = SAFE_POP
    out.push({ type: 'pop', x: s.x, y: s.y })
    return
  }
  g.lives--
  g.deaths++
  g.phase = 'dying'
  g.timer = DYING
  s.thrust = 0
  out.push({ type: 'lost', x: s.x, y: s.y, angle: s.angle, pity: pityOf(g), lives: g.lives })
}

function dropSaucer(g: Game) {
  g.saucer = null
  g.saucerWait = nextSaucerWait(g)
}

function moveSaucer(g: Game, dt: number, out: GameEvent[]) {
  const ufo = g.saucer
  if (!ufo) {
    g.saucerWait -= dt
    if (g.saucerWait > 0 || g.phase !== 'playing') return
    g.saucer = newSaucer(g.rng, g.field, g.score)
    out.push({ type: 'saucer-in', small: g.saucer.small })
    return
  }
  if (!flySaucer(ufo, g.rng, g.field, dt)) {
    dropSaucer(g)
    out.push({ type: 'saucer-out' })
    return
  }
  ufo.wait -= dt
  if (ufo.wait > 0 || g.phase !== 'playing') return
  ufo.wait = (1.1 + g.rng() * 0.8) * saucerPatience(pityOf(g))
  g.shots.push(saucerShot(ufo, g.rng, g.field, g.ship))
  out.push({ type: 'saucer-fire' })
}

/** The heartbeat quickens as the wave thins out. */
function beat(g: Game, dt: number, out: GameEvent[]) {
  g.beatWait -= dt
  if (g.beatWait > 0) return
  const left = g.rocks.reduce((n, r) => n + WEIGHT[r.size], 0)
  const urgency = 1 - Math.min(1, left / 28)
  g.beatWait = 0.72 - 0.36 * urgency
  out.push({ type: 'beat', beat: g.beats++, urgency })
}

function respawn(g: Game, out: GameEvent[]) {
  g.phase = 'playing'
  g.ship = { ...newShip(g.field), safe: SAFE_START, cooldown: 0.3, bubble: hasShield(pityOf(g)) }
  g.shots = g.shots.filter(s => !s.theirs)
  out.push({ type: 'respawn', x: g.ship.x, y: g.ship.y })
}

function nextWave(g: Game, out: GameEvent[]) {
  g.wave++
  g.phase = 'playing'
  g.rocks = newWave(g.rng, g.field, g.wave, g.ship, () => ++g.ids)
  g.beatWait = 0.5
  if (waveShield(pityOf(g), g.wave)) g.ship.bubble = true
  out.push({ type: 'wave', wave: g.wave })
}

function step(g: Game, dt: number, c: Controls, out: GameEvent[]) {
  if (g.phase === 'over') {
    // Nobody is flying, but the rocks do not know that: the last card comes up over a sky still moving.
    driftRocks(g.rocks, g.field, null, pityOf(g), g.wave, dt)
    return
  }
  const flying = g.phase === 'playing' || g.phase === 'clearing'
  if (flying) {
    flyShip(g.ship, c, g.field, dt)
    if (c.warp) warp(g, out)
    if (c.fire) fire(g, out)
  }
  driftRocks(g.rocks, g.field, flying ? g.ship : null, pityOf(g), g.wave, dt)
  g.shots = moveShots(g.shots, g.field, dt)
  moveSaucer(g, dt, out)
  hitThings(g, out)
  if (g.phase === 'playing') hitShip(g, out)

  if (g.phase === 'playing') {
    beat(g, dt, out)
    // The saucer has to be gone too, or a wave would end with somebody still shooting.
    if (g.rocks.length === 0 && !g.saucer) {
      g.phase = 'clearing'
      g.timer = CLEARING
      out.push({ type: 'cleared', wave: g.wave })
    }
    return
  }

  g.timer -= dt
  if (g.timer > 0) return
  if (g.phase === 'clearing') nextWave(g, out)
  else if (g.lives > 0) respawn(g, out)
  else {
    g.phase = 'over'
    out.push({ type: 'over', score: g.score, wave: g.wave, pity: pityOf(g) })
  }
}

export function tick(g: Game, dt: number, c: Controls): GameEvent[] {
  const out: GameEvent[] = []
  const steps = Math.max(1, Math.ceil(dt / STEP - 0.01))
  for (let i = 0; i < steps; i++) {
    // A warp is one jump however many steps the frame is cut into.
    step(g, dt / steps, i === 0 ? c : { ...c, warp: false }, out)
  }
  return out
}
