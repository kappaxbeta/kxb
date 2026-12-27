import {
  CELL_H,
  CELL_W,
  COLS,
  FIELD_W,
  FORMATION_TOP,
  ROWS,
  STEP_DOWN,
  STEP_X,
  WALL,
} from './field'
import { ALIEN, ROW_KIND, heightOf, widthOf, type Kind } from './sprites'

/**
 * The formation: forty-five aliens that move as one.
 *
 * It marches in steps rather than gliding - a couple of units sideways, a
 * pose swap, a pause - and the pause shrinks as the formation thins, so the
 * last few are frantic. At a wall the whole block drops a row and turns.
 * Where an alien stands is always the block's corner plus its cell, so
 * moving forty-five things is moving one point.
 */

export interface Alien {
  col: number
  row: number
  kind: Kind
  alive: boolean
}

export interface Formation {
  /** Top-left corner of cell (0, 0). */
  x: number
  y: number
  dir: 1 | -1
  /** Which of the two poses everybody is in. */
  pose: 0 | 1
  /** Seconds until the next step. */
  wait: number
  /** Steps taken, for the beat. */
  steps: number
  aliens: Alien[]
}

export const TOTAL = COLS * ROWS
const BLOCK_W = (COLS - 1) * CELL_W

export function topFor(wave: number): number {
  return FORMATION_TOP + Math.min(Math.max(wave - 1, 0), 5) * STEP_DOWN
}

export function newFormation(wave: number): Formation {
  const aliens: Alien[] = []
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) aliens.push({ col, row, kind: ROW_KIND[row], alive: true })
  }
  return {
    x: Math.round((FIELD_W - BLOCK_W - CELL_W) / 2),
    y: topFor(wave),
    dir: 1,
    pose: 0,
    wait: 0.6,
    steps: 0,
    aliens,
  }
}

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** The lit rectangle of one alien, centred in its cell. */
export function alienBox(f: Formation, a: Alien): Box {
  const art = ALIEN[a.kind][0]
  const w = widthOf(art)
  const h = heightOf(art)
  return {
    x: f.x + a.col * CELL_W + (CELL_W - w) / 2,
    y: f.y + a.row * CELL_H + (CELL_H - h) / 2,
    w,
    h,
  }
}

export const living = (f: Formation) => f.aliens.filter(a => a.alive)

/**
 * Seconds between steps. A full block takes its time; the last alien barely
 * pauses. Later waves start brisker, and pity (see ./pity) slows it all.
 */
export function stepDelay(alive: number, wave: number, slowdown: number): number {
  const crowd = alive / TOTAL
  const brisk = Math.max(0.62, 0.93 ** (wave - 1))
  return Math.max(0.028, (0.035 + 0.58 * crowd ** 1.2) * brisk * slowdown)
}

/**
 * One step: sideways, or - when that would cross a wall - down and turned.
 * Returns whether it went down, which is when the shields get chewed and
 * the landing is checked.
 */
export function step(f: Formation): boolean {
  f.steps++
  f.pose = f.pose === 0 ? 1 : 0
  const alive = living(f)
  if (!alive.length) return false
  let left = Infinity
  let right = -Infinity
  for (const a of alive) {
    const b = alienBox(f, a)
    left = Math.min(left, b.x)
    right = Math.max(right, b.x + b.w)
  }
  const nx = f.dir * STEP_X
  if (left + nx < WALL || right + nx > FIELD_W - WALL) {
    f.y += STEP_DOWN
    f.dir = f.dir === 1 ? -1 : 1
    return true
  }
  f.x += nx
  return false
}

/** The lowest edge of anybody still standing: how close the landing is. */
export function bottomEdge(f: Formation): number {
  let bottom = -Infinity
  for (const a of f.aliens) {
    if (!a.alive) continue
    const b = alienBox(f, a)
    bottom = Math.max(bottom, b.y + b.h)
  }
  return bottom
}

/** The alien in a column nearest the ground, who is the only one there allowed to drop a bomb. */
export function lowestIn(f: Formation, col: number): Alien | undefined {
  let found: Alien | undefined
  for (const a of f.aliens) if (a.alive && a.col === col && (!found || a.row > found.row)) found = a
  return found
}
