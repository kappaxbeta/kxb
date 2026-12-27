import type { Game } from '../../rules/game'
import { cellsOf, type Cell, type Kind } from '../../rules/pieces'
import { COLUMNS, HIDDEN } from '../../rules/well'
import { burst, dust, fly, type Spark } from './sparks'

/**
 * What is going off at the moment.
 *
 * It watches the game rather than being called by it: every event in the rules
 * is numbered, so a number that has moved is a thing to celebrate. The rules
 * never learn that any of this exists.
 *
 * `calm` is somebody who has asked their system for less motion. They still see
 * which rows went, as a glow that fades; nothing flies, shakes or slides.
 */

export interface Clear {
  /** Rows as the player saw them, from the top of the visible well. */
  rows: number[]
  points: number
  age: number
}

export interface Trail {
  cells: Cell[]
  kind: Kind
  fell: number
  age: number
}

export interface Show {
  calm: boolean
  sparks: Spark[]
  clear: Clear | null
  trail: Trail | null
  /** Seconds since the level went up, or since the end. Infinite is "not lately". */
  levelled: number
  ended: number
  /** How hard the pit is shaking, and how brightly its rim burns. Both die away. */
  shake: number
  heat: number
}

const HUE: Record<Kind, number> = { I: 42, O: 38, T: 7, S: 155, Z: 335, J: 209, L: 257 }

export const hueAt = (x: number): number => (x / COLUMNS) * 330

const quiet = (calm: boolean): Show => ({
  calm,
  sparks: [],
  clear: null,
  trail: null,
  levelled: Infinity,
  ended: Infinity,
  shake: 0,
  heat: 0,
})

function explode(rows: number[]): Spark[] {
  // More per block the more rows there are: four is not four ones.
  const each = 7 + rows.length * 2
  return rows.flatMap((y) =>
    Array.from({ length: COLUMNS }, (_, x) =>
      // From the middle outwards, so it reads as one blast and not ten.
      burst(x, y, hueAt(x), each, Math.abs(x - (COLUMNS - 1) / 2) * 0.022),
    ).flat(),
  )
}

export function createShow(calm: boolean) {
  let show = quiet(calm)
  let seen: Game | null = null

  const land = ({ landed }: Game) => {
    if (!landed.piece || landed.id === 0) return
    const { kind } = landed.piece
    const cells = cellsOf(landed.piece).map(({ x, y }) => ({ x, y: y - HIDDEN }))
    show.trail = { cells, kind, fell: landed.fell, age: 0 }
    if (calm) return
    const force = Math.min(1, landed.fell / 14)
    const floor = Math.max(...cells.map(({ y }) => y)) + 1
    const feet = cells.filter(({ y }) => y === floor - 1)
    show.sparks.push(...feet.flatMap(({ x }) => dust(x, floor, HUE[kind], force)))
    show.shake = Math.max(show.shake, force * 0.12)
  }

  const clear = ({ cleared, streak }: Game) => {
    const rows = cleared.rows.map((y) => y - HIDDEN)
    show.clear = { rows, points: cleared.points, age: 0 }
    show.heat = Math.min(1, 0.4 + rows.length * 0.15 + streak * 0.05)
    if (calm) return
    show.sparks.push(...explode(rows))
    show.shake = 0.1 + rows.length * 0.08
  }

  return {
    /** Notice what changed since last time, and let the rest burn down. */
    advance(game: Game, ms: number): Show {
      const seconds = Math.min(ms, 100) / 1000
      show.sparks = fly(show.sparks, seconds)
      show.levelled += seconds
      show.ended += seconds
      show.shake *= Math.exp(-9 * seconds)
      show.heat *= Math.exp(-1.6 * seconds)
      if (show.clear) show.clear.age += seconds
      if (show.trail) show.trail.age += seconds

      if (seen && game !== seen) {
        // Numbers only go backwards when somebody has started again.
        if (game.landed.id < seen.landed.id) show = quiet(calm)
        else {
          if (game.landed.id > seen.landed.id) land(game)
          if (game.cleared.id > seen.cleared.id) clear(game)
          if (game.level > seen.level) show.levelled = 0
          if (game.over && !seen.over) show.ended = 0
        }
      }
      seen = game
      return show
    },
  }
}
