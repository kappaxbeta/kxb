import {
  BOMB_LEN,
  FIELD_W,
  PRISM_SPEED,
  PRISM_Y,
  SHIP_H,
  SHIP_MARGIN,
  SHIP_SPEED,
  SHIP_W,
  SHIP_Y,
  SHOT_LEN,
  SHOT_SPEED,
  COLS,
  CELL_W,
} from './field'
import {
  alienBox,
  bottomEdge,
  living,
  lowestIn,
  newFormation,
  step,
  stepDelay,
  topFor,
  type Formation,
} from './formation'
import {
  bombDelayFactor,
  bombSpeedFactor,
  hasShield,
  hasSpread,
  marchSlowdown,
  pityLevel,
} from './pity'
import { seeded, type Random } from './random'
import { grind, hitShield, newShields, splat, type Shield } from './shields'
import { POINTS, PRISM, widthOf, heightOf, type Kind } from './sprites'

/**
 * The game, frame by frame, with no screen attached.
 *
 * `tick` takes the time that passed and what the hands are doing, moves
 * everything, and returns what happened as events - a kill, a step, a lost
 * ship - for whoever is listening to turn into sound and sparks. It never
 * draws and never reads the clock, so ./game.test.ts can play a whole
 * invasion in a loop.
 *
 * Phases: `playing`; `dying` (the ship is gone, everything holds its breath);
 * `clearing` (the wave is beaten, the next is on its way); `over`.
 */

export interface Controls {
  /** -1 to 1 from the keys. */
  move: number
  /** A field x to slide toward, from a pointer; wins over `move` when set. */
  target: number | null
  fire: boolean
}

export const IDLE: Controls = { move: 0, target: null, fire: false }

export interface Shot {
  x: number
  y: number
  vx: number
}

export interface Bomb {
  x: number
  y: number
  speed: number
  /** Which of the two bomb shapes, so they do not all wiggle in step. */
  style: 0 | 1
}

export interface Prism {
  x: number
  dir: 1 | -1
  points: number
}

export type Phase = 'playing' | 'dying' | 'clearing' | 'over'

export interface Game {
  rng: Random
  phase: Phase
  /** Seconds left in `dying` or `clearing`. */
  timer: number
  wave: number
  score: number
  lives: number
  deaths: number
  ship: { x: number; cooldown: number; bubble: boolean }
  formation: Formation
  shields: Shield[]
  shots: Shot[]
  bombs: Bomb[]
  bombWait: number
  prism: Prism | null
  prismWait: number
  /** Score at which the next spare ship is handed over. */
  nextSpare: number
  /** How the last ship was lost, for the last card. */
  landed: boolean
}

export type GameEvent =
  | { type: 'fire'; x: number; spread: boolean }
  | { type: 'kill'; x: number; y: number; kind: Kind; points: number }
  | { type: 'step'; beat: number; alive: number }
  | { type: 'drop' }
  | { type: 'chip'; x: number; y: number }
  | { type: 'clash'; x: number; y: number }
  | { type: 'prism-in' }
  | { type: 'prism-out' }
  | { type: 'prism-hit'; x: number; y: number; points: number }
  | { type: 'pop'; x: number; y: number }
  | { type: 'lost'; x: number; y: number; landed: boolean; pity: number; lives: number }
  | { type: 'respawn' }
  | { type: 'cleared'; wave: number }
  | { type: 'wave'; wave: number }
  | { type: 'spare'; lives: number }
  | { type: 'score'; score: number }
  | { type: 'over'; score: number; wave: number; pity: number; landed: boolean }

export const START_LIVES = 3
const MAX_LIVES = 6
const SPARE_EVERY = 2000
const COOLDOWN = 0.3
const MAX_SHOTS = 2
const DYING = 1.7
const CLEARING = 2.2
const PRISM_VALUES = [50, 100, 150, 300]

export const pityOf = (g: Game) => pityLevel(g.deaths)

export function newGame(seed = 1): Game {
  const g: Game = {
    rng: seeded(seed),
    phase: 'playing',
    timer: 0,
    wave: 1,
    score: 0,
    lives: START_LIVES,
    deaths: 0,
    ship: { x: FIELD_W / 2, cooldown: 0, bubble: false },
    formation: newFormation(1),
    shields: newShields(),
    shots: [],
    bombs: [],
    bombWait: 1.6,
    prism: null,
    prismWait: 0,
    nextSpare: SPARE_EVERY,
    landed: false,
  }
  g.prismWait = nextPrismWait(g)
  return g
}

function nextPrismWait(g: Game) {
  return 16 + g.rng() * 10
}

function bombDelay(g: Game) {
  const base = Math.max(0.38, 1.15 - 0.08 * (g.wave - 1))
  return base * bombDelayFactor(pityOf(g)) * (0.55 + g.rng() * 0.9)
}

function maxBombs(g: Game) {
  return Math.min(2 + g.wave, 6) - (pityOf(g) >= 1 ? 1 : 0)
}

function add(g: Game, points: number, out: GameEvent[]) {
  g.score += points
  out.push({ type: 'score', score: g.score })
  while (g.score >= g.nextSpare) {
    g.nextSpare += SPARE_EVERY
    if (g.lives < MAX_LIVES) {
      g.lives++
      out.push({ type: 'spare', lives: g.lives })
    }
  }
}

function moveShip(g: Game, c: Controls, dt: number) {
  const s = g.ship
  let v = c.move * SHIP_SPEED
  if (c.target !== null) {
    // A pointer is a place, not a push: slide there a little faster than the keys would.
    const gap = c.target - s.x
    v = Math.sign(gap) * Math.min(Math.abs(gap) / dt, SHIP_SPEED * 1.6)
  }
  s.x = Math.max(SHIP_MARGIN, Math.min(FIELD_W - SHIP_MARGIN, s.x + v * dt))
}

function fire(g: Game, out: GameEvent[]) {
  const s = g.ship
  if (s.cooldown > 0 || g.shots.length >= MAX_SHOTS) return
  s.cooldown = COOLDOWN
  const y = SHIP_Y - SHOT_LEN
  const spread = hasSpread(pityOf(g))
  g.shots.push({ x: s.x, y, vx: 0 })
  if (spread) {
    g.shots.push({ x: s.x - 3, y: y + 2, vx: -46 }, { x: s.x + 3, y: y + 2, vx: 46 })
  }
  out.push({ type: 'fire', x: s.x, spread })
}

/** Your shots: up, into shields, aliens, the prism, or a bomb coming the other way. */
function moveShots(g: Game, dt: number, out: GameEvent[]) {
  const f = g.formation
  g.shots = g.shots.filter(shot => {
    const from = shot.y
    shot.y -= SHOT_SPEED * dt
    shot.x += shot.vx * dt
    if (shot.y + SHOT_LEN < 0 || shot.x < 0 || shot.x > FIELD_W) return false

    const chip = hitShield(g.shields, shot.x, from + SHOT_LEN, shot.y)
    if (chip) {
      splat(chip.s, chip.x, chip.y, g.rng, 2.2)
      out.push({ type: 'chip', x: chip.x, y: chip.y })
      return false
    }

    for (const b of g.bombs) {
      if (Math.abs(b.x - shot.x) < 3 && shot.y < b.y + BOMB_LEN && shot.y + SHOT_LEN > b.y) {
        b.y = Infinity
        out.push({ type: 'clash', x: shot.x, y: shot.y })
        return false
      }
    }

    for (const a of f.aliens) {
      if (!a.alive) continue
      const box = alienBox(f, a)
      if (shot.x >= box.x && shot.x <= box.x + box.w && shot.y <= box.y + box.h && shot.y + SHOT_LEN >= box.y) {
        a.alive = false
        add(g, POINTS[a.kind], out)
        out.push({ type: 'kill', x: box.x + box.w / 2, y: box.y + box.h / 2, kind: a.kind, points: POINTS[a.kind] })
        return false
      }
    }

    const p = g.prism
    if (p) {
      const w = widthOf(PRISM)
      const h = heightOf(PRISM)
      if (Math.abs(shot.x - p.x) <= w / 2 && shot.y <= PRISM_Y + h && shot.y + SHOT_LEN >= PRISM_Y) {
        add(g, p.points, out)
        out.push({ type: 'prism-hit', x: p.x, y: PRISM_Y + h / 2, points: p.points })
        g.prism = null
        g.prismWait = nextPrismWait(g)
        return false
      }
    }
    return true
  })
  g.bombs = g.bombs.filter(b => Number.isFinite(b.y))
}

/** Their bombs: down, into shields, into you. */
function moveBombs(g: Game, dt: number, out: GameEvent[]) {
  const s = g.ship
  g.bombs = g.bombs.filter(b => {
    const from = b.y
    b.y += b.speed * dt
    const chip = hitShield(g.shields, b.x, from, b.y + BOMB_LEN)
    if (chip) {
      splat(chip.s, chip.x, chip.y, g.rng)
      out.push({ type: 'chip', x: chip.x, y: chip.y })
      return false
    }
    if (g.phase === 'playing' && Math.abs(b.x - s.x) <= SHIP_W / 2 && b.y + BOMB_LEN >= SHIP_Y + 1 && b.y <= SHIP_Y + SHIP_H) {
      if (s.bubble) {
        s.bubble = false
        out.push({ type: 'pop', x: s.x, y: SHIP_Y })
      } else {
        lose(g, false, out)
      }
      return false
    }
    return b.y < SHIP_Y + SHIP_H + 20
  })
}

function dropBomb(g: Game, dt: number, out: GameEvent[]) {
  g.bombWait -= dt
  if (g.bombWait > 0) return
  g.bombWait = bombDelay(g)
  if (g.bombs.length >= maxBombs(g)) return
  const f = g.formation
  const columns = [...new Set(living(f).map(a => a.col))]
  if (!columns.length) return
  // Two in five bombs are aimed: the column over the cannon, or the nearest one.
  let col: number
  if (g.rng() < 0.4) {
    col = columns.reduce((best, c) => {
      const centre = (k: number) => f.x + k * CELL_W + CELL_W / 2
      return Math.abs(centre(c) - g.ship.x) < Math.abs(centre(best) - g.ship.x) ? c : best
    }, columns[0])
  } else {
    col = columns[Math.floor(g.rng() * columns.length)]
  }
  const shooter = lowestIn(f, Math.min(col, COLS - 1))
  if (!shooter) return
  const box = alienBox(f, shooter)
  const speed = (72 + 6 * Math.min(g.wave, 8)) * bombSpeedFactor(pityOf(g)) * (0.85 + g.rng() * 0.3)
  g.bombs.push({ x: Math.round(box.x + box.w / 2), y: box.y + box.h, speed, style: g.rng() < 0.5 ? 0 : 1 })
  out.push({ type: 'drop' })
}

function movePrism(g: Game, dt: number, out: GameEvent[]) {
  const p = g.prism
  if (p) {
    p.x += p.dir * PRISM_SPEED * dt
    const half = widthOf(PRISM) / 2
    if (p.x < -half - 2 || p.x > FIELD_W + half + 2) {
      g.prism = null
      g.prismWait = nextPrismWait(g)
      out.push({ type: 'prism-out' })
    }
    return
  }
  g.prismWait -= dt
  // Not when the block is nearly gone: the last few aliens are the show.
  if (g.prismWait > 0 || living(g.formation).length < 8) return
  const dir = g.rng() < 0.5 ? 1 : -1
  const half = widthOf(PRISM) / 2
  g.prism = {
    x: dir === 1 ? -half : FIELD_W + half,
    dir,
    points: PRISM_VALUES[Math.floor(g.rng() * PRISM_VALUES.length)],
  }
  out.push({ type: 'prism-in' })
}

function march(g: Game, dt: number, out: GameEvent[]) {
  const f = g.formation
  f.wait -= dt
  if (f.wait > 0) return
  const alive = living(f).length
  f.wait = stepDelay(alive, g.wave, marchSlowdown(pityOf(g)))
  const down = step(f)
  out.push({ type: 'step', beat: f.steps, alive })
  if (!down) return
  for (const a of f.aliens) {
    if (!a.alive) continue
    const b = alienBox(f, a)
    grind(g.shields, b.x, b.y, b.w, b.h)
  }
  if (bottomEdge(f) >= SHIP_Y) lose(g, true, out)
}

function lose(g: Game, landed: boolean, out: GameEvent[]) {
  if (g.phase !== 'playing') return
  g.lives--
  g.deaths++
  g.landed = landed
  g.phase = 'dying'
  g.timer = DYING
  g.shots = []
  g.ship.bubble = false
  out.push({ type: 'lost', x: g.ship.x, y: SHIP_Y + SHIP_H / 2, landed, pity: pityOf(g), lives: g.lives })
  // Landing is forgiven on the spot - this is a pity game: the block is
  // sent back up to where the wave began, minus the ship it cost.
  if (landed) g.formation.y = topFor(g.wave)
}

function respawn(g: Game, out: GameEvent[]) {
  g.phase = 'playing'
  g.ship.x = FIELD_W / 2
  g.ship.cooldown = 0.4
  g.ship.bubble = hasShield(pityOf(g))
  g.bombs = []
  g.bombWait = 1.4
  out.push({ type: 'respawn' })
}

function nextWave(g: Game, out: GameEvent[]) {
  g.wave++
  g.phase = 'playing'
  g.formation = newFormation(g.wave)
  g.shields = newShields()
  g.shots = []
  g.bombs = []
  g.bombWait = 1.6
  g.ship.bubble = hasShield(pityOf(g))
  out.push({ type: 'wave', wave: g.wave })
}

export function tick(g: Game, dt: number, c: Controls): GameEvent[] {
  const out: GameEvent[] = []
  if (g.phase === 'over') return out

  if (g.phase === 'dying') {
    // The bombs already falling finish falling; the formation holds still.
    moveBombs(g, dt, out)
    movePrism(g, dt, out)
    g.timer -= dt
    if (g.timer <= 0) {
      if (g.lives <= 0) {
        g.phase = 'over'
        out.push({ type: 'over', score: g.score, wave: g.wave, pity: pityOf(g), landed: g.landed })
      } else respawn(g, out)
    }
    return out
  }

  if (g.phase === 'clearing') {
    moveShip(g, c, dt)
    g.timer -= dt
    if (g.timer <= 0) nextWave(g, out)
    return out
  }

  g.ship.cooldown = Math.max(0, g.ship.cooldown - dt)
  moveShip(g, c, dt)
  if (c.fire) fire(g, out)
  moveShots(g, dt, out)
  march(g, dt, out)
  if (g.phase !== 'playing') return out
  dropBomb(g, dt, out)
  moveBombs(g, dt, out)
  movePrism(g, dt, out)

  if (g.phase === 'playing' && living(g.formation).length === 0) {
    g.phase = 'clearing'
    g.timer = CLEARING
    g.bombs = []
    g.shots = []
    if (g.prism) {
      g.prism = null
      out.push({ type: 'prism-out' })
    }
    out.push({ type: 'cleared', wave: g.wave })
  }
  return out
}
