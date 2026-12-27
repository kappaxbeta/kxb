import { DIRS, DOOR, DX, DY, FLOOR, H, NEST, W, gap, index, kindAt, opposite, wrapX, type Dir, type Tile } from './grid'
import type { Maze } from './maze'
import { mover, type Mover } from './mover'
import type { Random } from './random'

/**
 * The four things chasing you, and how each one decides where to go.
 *
 * A glitch never plans a route. At every tile centre it looks at the ways out
 * - never back the way it came - and takes whichever lands closest to the
 * tile it wants. That is the whole intelligence, and it is enough: four
 * glitches wanting four *different* tiles is what makes them feel like a
 * pack rather than a queue.
 *
 * - SPIKE wants your tile.
 * - LAG wants three tiles ahead of you, so it cuts you off.
 * - ECHO wants your reflection in the mirror line, so it comes at you from
 *   the other side of a maze that is the same on both.
 * - STATIC hunts you from far away and loses its nerve up close.
 *
 * Every so often they all give up and drift to their own corners for a few
 * seconds (`roaming`), which is the breather a chase needs. Going home -
 * leaving the nest, or limping back to it once picked - follows a distance
 * field instead (./maze `toExit`, `toNest`), because a glitch that cannot find
 * its own door is a stuck glitch.
 */

export type GlitchMode = 'home' | 'leaving' | 'out' | 'scared' | 'reboot'

export interface Glitch extends Mover {
  kind: number
  mode: GlitchMode
  /** Seconds left before a glitch at home starts for the door. */
  wait: number
}

export interface GlitchKind {
  name: string
  /** Corners of the polygon it is drawn as. */
  sides: number
  colour: string
  /** Where it drifts while roaming: just off the board, so it circles that corner. */
  corner: Tile
}

export const KINDS: readonly GlitchKind[] = [
  { name: 'SPIKE', sides: 3, colour: '#ff3fd2', corner: { x: W - 3, y: -3 } },
  { name: 'LAG', sides: 4, colour: '#36e6ff', corner: { x: 2, y: -3 } },
  { name: 'ECHO', sides: 6, colour: '#b06bff', corner: { x: W, y: H + 2 } },
  { name: 'STATIC', sides: 5, colour: '#ff9a3d', corner: { x: -1, y: H + 2 } },
]

/** Seconds after the start whistle each one leaves the nest. */
const RELEASE = [0, 1.6, 5, 9]

export function glitchesFor(maze: Maze): Glitch[] {
  return maze.homes.map((home, kind) => ({
    ...mover(home.x, home.y, kind === 0 ? 1 : 0),
    kind,
    mode: kind === 0 ? 'out' : 'home',
    wait: RELEASE[kind],
  }))
}

/** Turn round on the spot - between centres too. What a mode change does. */
export function turnAround(g: Glitch): void {
  if (g.progress > 0) {
    g.x = wrapX(g.x + DX[g.dir])
    g.y += DY[g.dir]
    g.progress = 1 - g.progress
  }
  g.dir = opposite(g.dir)
}

export interface Chase {
  /** The picker's tile and heading. */
  picker: Tile & { dir: Dir }
  roaming: boolean
  /** Mercy's third rung: wander only, and turn away when close. */
  shy: boolean
}

/** The tile a glitch that is out and hunting is heading for. */
export function targetOf(g: Glitch, chase: Chase): Tile {
  const kind = KINDS[g.kind]
  const { picker } = chase
  const near = gap(g.x, g.y, picker.x, picker.y)
  if (chase.shy) {
    // Look the other way: aim through yourself, away from the picker.
    if (near < 4) return { x: g.x + (g.x - picker.x) * 4, y: g.y + (g.y - picker.y) * 4 }
    return kind.corner
  }
  if (chase.roaming) return kind.corner
  switch (kind.name) {
    case 'LAG':
      return { x: picker.x + DX[picker.dir] * 3, y: picker.y + DY[picker.dir] * 3 }
    case 'ECHO':
      return { x: W - 1 - picker.x, y: picker.y }
    case 'STATIC':
      return near > 7 ? picker : kind.corner
    default:
      return picker
  }
}

/** Where a glitch may stand: corridors always, the nest and its door only on the way in or out. */
function open(g: Glitch, maze: Maze, x: number, y: number): boolean {
  const kind = kindAt(maze.tiles, x, y)
  if (kind === FLOOR) return true
  if (kind === NEST || kind === DOOR) return g.mode === 'leaving' || g.mode === 'reboot' || g.mode === 'home'
  return false
}

/** The answer a glitch gives `step` at a tile centre. */
export function chooseFor(g: Glitch, maze: Maze, chase: Chase, random: Random): Dir | null {
  if (g.mode === 'leaving' && g.x === maze.exit.x && g.y === maze.exit.y) g.mode = 'out'

  const field = g.mode === 'leaving' ? maze.toExit : g.mode === 'reboot' ? maze.toNest : null
  if (field) {
    let best: Dir | null = null
    let bestD = Infinity
    for (const dir of DIRS) {
      const nx = g.x + DX[dir]
      const ny = g.y + DY[dir]
      if (!open(g, maze, nx, ny)) continue
      const d = field[index(nx, ny)]
      if (d >= 0 && d < bestD) {
        bestD = d
        best = dir
      }
    }
    return best
  }

  const back = opposite(g.dir)
  let ways = DIRS.filter((dir) => dir !== back && open(g, maze, g.x + DX[dir], g.y + DY[dir]))
  // Only a dead end - which ./maze promises never to grow - would leave none.
  if (!ways.length) ways = open(g, maze, g.x + DX[back], g.y + DY[back]) ? [back] : []
  if (!ways.length) return null
  if (g.mode === 'scared') return ways[Math.floor(random() * ways.length)]

  const target = targetOf(g, chase)
  let best = ways[0]
  let bestD = Infinity
  for (const dir of ways) {
    const d = (g.x + DX[dir] - target.x) ** 2 + (g.y + DY[dir] - target.y) ** 2
    if (d < bestD) {
      bestD = d
      best = dir
    }
  }
  return best
}
