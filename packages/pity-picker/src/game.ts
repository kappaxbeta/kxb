import { DX, DY, FLOOR, H, W, gap, index, kindAt, opposite, wrapX, type Dir } from './grid'
import { chooseFor, glitchesFor, turnAround, type Glitch } from './glitches'
import { PRISM, SHARD, growMaze, type Maze } from './maze'
import { inTunnel, mover, placeOf, step, type Mover } from './mover'
import { mercyFor } from './pity'
import { mazeCode, nextSeed, seeded, type Random } from './random'

/**
 * The frame-by-frame machine: a maze, a picker, four glitches, and the
 * phases a run goes through.
 *
 *     ready -> play -> caught -> ready ...       (a life spent)
 *                   -> clear  -> ready ...       (a maze picked clean; the next one grows)
 *              caught -> over                    (the last life)
 *
 * Plain data and one `tick`, no clock and no canvas, so a test can play it and
 * ./autopilot can play it behind the cover. `tick` returns what happened this
 * frame as events; the engine turns those into sound and React turns them into
 * a score.
 *
 * A demo run (the one behind the cover) never ends: a catch costs no life
 * and the game cannot be over.
 */

export type Phase = 'ready' | 'play' | 'caught' | 'clear' | 'over'

export interface Picker extends Mover {
  /** The direction the hand is asking for, kept until it can be taken. */
  want: Dir | null
}

export interface Game {
  /** The run's first maze; every later maze grows from it (./random `nextSeed`). */
  seed: number
  /** Which maze of the run this is, from 0. */
  level: number
  maze: Maze
  /** What is still lying in the maze, per tile: 0, SHARD or PRISM. */
  pickups: Uint8Array
  left: number
  score: number
  lives: number
  /** Catches in *this* maze: what the pity is measured in (./pity). */
  caught: number
  caughtTotal: number
  cleared: number
  phase: Phase
  /** Seconds since the phase began. */
  phaseTime: number
  /** Seconds of play in this life, for the roam/hunt schedule. */
  modeClock: number
  roaming: boolean
  /** Seconds left on a prism. */
  scared: number
  /** Glitches picked on this prism: each one is worth twice the last. */
  chain: number
  picker: Picker
  glitches: Glitch[]
  demo: boolean
  random: Random
}

export type GameEvent =
  | { type: 'ready' }
  | { type: 'go' }
  | { type: 'pick'; x: number; y: number; magnet: boolean }
  | { type: 'prism'; x: number; y: number }
  | { type: 'unpick'; x: number; y: number; points: number; kind: number }
  | { type: 'caught'; x: number; y: number }
  | { type: 'pity'; caught: number }
  | { type: 'clear' }
  | { type: 'life' }
  | { type: 'over' }

export const POINTS = { shard: 10, prism: 50, glitch: 200, clear: 500 }
const START_LIVES = 3
const MAX_LIVES = 5
/** Roam, hunt, roam, hunt... in seconds; after the last, hunting for good. */
const SCHEDULE = [6, 18, 6, 20, 4]
const READY_FOR = { play: 2.2, demo: 0.9 }
const CAUGHT_FOR = 1.7
const CLEAR_FOR = 2.6

export function newGame(seed: number, demo = false): Game {
  const maze = growMaze(seed)
  const game: Game = {
    seed,
    level: 0,
    maze,
    pickups: maze.pickups.slice(),
    left: 0,
    score: 0,
    lives: START_LIVES,
    caught: 0,
    caughtTotal: 0,
    cleared: 0,
    phase: 'ready',
    phaseTime: 0,
    modeClock: 0,
    roaming: true,
    scared: 0,
    chain: 0,
    picker: { ...mover(maze.start.x, maze.start.y, 1), want: null },
    glitches: glitchesFor(maze),
    demo,
    random: seeded(seed ^ 0x5eed),
  }
  game.left = countLeft(game.pickups)
  return game
}

/** The code shown for the maze being played - the run's own on maze one. */
export function codeOf(game: Game): string {
  return mazeCode(game.maze.seed)
}

function countLeft(pickups: Uint8Array): number {
  let n = 0
  for (const p of pickups) if (p) n += 1
  return n
}

/** Everybody back to the start, the maze as it is: after a catch. */
function placeEveryone(game: Game): void {
  const { start } = game.maze
  game.picker = { ...mover(start.x, start.y, 1), want: null }
  game.glitches = glitchesFor(game.maze)
  game.modeClock = 0
  game.roaming = true
  game.scared = 0
  game.chain = 0
}

function nextMaze(game: Game): void {
  game.level += 1
  game.maze = growMaze(nextSeed(game.seed, game.level))
  game.pickups = game.maze.pickups.slice()
  game.left = countLeft(game.pickups)
  game.caught = 0
  placeEveryone(game)
}

function enter(game: Game, phase: Phase): void {
  game.phase = phase
  game.phaseTime = 0
}

const speeds = (game: Game) => {
  const level = Math.min(game.level, 4)
  const mercy = mercyFor(game.caught)
  return {
    picker: (7.2 + 0.15 * level) * mercy.pickerSpeed,
    glitch: (6.3 + 0.35 * level) * mercy.glitchSpeed,
    mercy,
  }
}

const walkable = (game: Game, x: number, y: number) => kindAt(game.maze.tiles, x, y) === FLOOR

/**
 * One frame. `want` is the hand's latest direction, if it gave one; `pilot`,
 * when there is one (./autopilot, behind the cover), is asked at every tile
 * centre the picker passes - several a frame at speed - and outranks it.
 */
export function tick(
  game: Game,
  dt: number,
  want: Dir | null,
  pilot?: (game: Game) => Dir | null,
): GameEvent[] {
  const events: GameEvent[] = []
  game.phaseTime += dt

  if (game.phase === 'ready') {
    if (game.phaseTime >= (game.demo ? READY_FOR.demo : READY_FOR.play)) {
      enter(game, 'play')
      events.push({ type: 'go' })
    }
    return events
  }
  if (game.phase === 'caught') {
    if (game.phaseTime >= CAUGHT_FOR) {
      if (game.lives <= 0 && !game.demo) {
        enter(game, 'over')
        events.push({ type: 'over' })
      } else {
        placeEveryone(game)
        enter(game, 'ready')
        events.push({ type: 'ready' })
      }
    }
    return events
  }
  if (game.phase === 'clear') {
    if (game.phaseTime >= CLEAR_FOR) {
      nextMaze(game)
      enter(game, 'ready')
      events.push({ type: 'ready' })
    }
    return events
  }
  if (game.phase === 'over') return events

  const { picker: pickerSpeed, glitch: glitchSpeed, mercy } = speeds(game)

  // The schedule only runs while nobody is scared, so a prism is never wasted on a roam.
  if (game.scared > 0) {
    game.scared = Math.max(0, game.scared - dt)
    if (game.scared === 0) for (const g of game.glitches) if (g.mode === 'scared') g.mode = 'out'
  } else {
    game.modeClock += dt
    let t = game.modeClock
    let roaming = false
    for (let i = 0; i < SCHEDULE.length; i += 1) {
      if (t < SCHEDULE[i]) {
        roaming = i % 2 === 0
        break
      }
      t -= SCHEDULE[i]
    }
    if (roaming !== game.roaming) {
      game.roaming = roaming
      for (const g of game.glitches) if (g.mode === 'out') turnAround(g)
    }
  }

  // The picker.
  const p = game.picker
  if (want !== null) p.want = want
  step(
    p,
    pickerSpeed * dt,
    (m) => {
      if (pilot) p.want = pilot(game) ?? p.want
      if (p.want !== null && walkable(game, m.x + DX[p.want], m.y + DY[p.want])) return p.want
      if (walkable(game, m.x + DX[m.dir], m.y + DY[m.dir])) return m.dir
      return null
    },
    p.want !== null && p.want === opposite(p.dir) ? p.want : null,
  )
  const at = placeOf(p)
  const tile = { x: wrapX(Math.round(at.x)), y: Math.round(at.y) }

  const take = (x: number, y: number, magnet: boolean) => {
    const i = index(x, y)
    const what = game.pickups[i]
    if (!what) return
    game.pickups[i] = 0
    game.left -= 1
    if (what === PRISM) {
      game.score += POINTS.prism
      game.scared = Math.max(2.5, 7 - game.level) + mercy.prismBonus
      game.chain = 0
      for (const g of game.glitches) {
        if (g.mode === 'out' || g.mode === 'scared') {
          if (g.mode === 'out') turnAround(g)
          g.mode = 'scared'
        }
      }
      events.push({ type: 'prism', x, y })
    } else {
      game.score += POINTS.shard
      events.push({ type: 'pick', x, y, magnet })
    }
  }
  take(tile.x, tile.y, false)
  if (mercy.magnet > 0) {
    const r = Math.ceil(mercy.magnet)
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        const x = wrapX(tile.x + dx)
        const y = tile.y + dy
        if (y < 0 || y >= H) continue
        if (game.pickups[index(x, y)] === SHARD && gap(at.x, at.y, tile.x + dx, y) <= mercy.magnet) take(x, y, true)
      }
    }
  }

  // The glitches.
  const chase = { picker: { x: tile.x, y: tile.y, dir: p.dir }, roaming: game.roaming, shy: mercy.shy }
  for (const g of game.glitches) {
    if (g.mode === 'home') {
      g.wait -= dt
      if (g.wait <= 0) g.mode = 'leaving'
      else continue
    }
    let speed = glitchSpeed
    if (g.mode === 'scared') speed *= 0.55
    if (g.mode === 'leaving') speed *= 0.6
    if (g.mode === 'reboot') speed = 15
    if (g.mode !== 'reboot' && inTunnel(g, game.maze.tunnel)) speed *= 0.5
    step(g, speed * dt, (m) => {
      const glitch = m as Glitch
      if (glitch.mode === 'reboot' && glitch.x === game.maze.homes[2].x && glitch.y === game.maze.homes[2].y) {
        glitch.mode = 'home'
        glitch.wait = 0.5
        return null
      }
      return chooseFor(glitch, game.maze, chase, game.random)
    })
  }

  // Who touched whom.
  for (const g of game.glitches) {
    if (g.mode === 'home' || g.mode === 'leaving' || g.mode === 'reboot') continue
    const there = placeOf(g)
    if (gap(at.x, at.y, there.x, there.y) > 0.62) continue
    if (g.mode === 'scared') {
      const points = POINTS.glitch * 2 ** game.chain
      game.chain += 1
      game.score += points
      g.mode = 'reboot'
      events.push({ type: 'unpick', x: there.x, y: there.y, points, kind: g.kind })
      continue
    }
    enter(game, 'caught')
    events.push({ type: 'caught', x: at.x, y: at.y })
    // The demo pays no lives but takes the pity like anyone, which is what
    // lets it get unstuck - and shows the joke to whoever is watching.
    game.caught += 1
    game.caughtTotal += 1
    if (!game.demo) game.lives -= 1
    if (game.demo || game.lives > 0) events.push({ type: 'pity', caught: game.caught })
    return events
  }

  if (game.left === 0) {
    game.score += POINTS.clear
    game.cleared += 1
    if (!game.demo && game.lives < MAX_LIVES) {
      game.lives += 1
      events.push({ type: 'life' })
    }
    enter(game, 'clear')
    events.push({ type: 'clear' })
  }
  return events
}

/** Whether a tile is on the board - for drawing a mover half through the tunnel. */
export const onBoard = (x: number, y: number) => x >= 0 && x < W && y >= 0 && y < H
