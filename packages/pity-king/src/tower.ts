/**
 * What a tower is, and the measurements every other file agrees on.
 *
 * The game is two-dimensional - x across, y up - and only the pictures are
 * deep. A tower is a stack of girders, each one a straight sloped segment, the
 * ladders between them, a king on the top girder throwing rings, and a short
 * flat ledge above him with the crown on it. Climb to the crown and the tower
 * is yours.
 *
 * Girders slope so that rings roll *away* from the king and down, and each one
 * stops short of the wall at its low end: that gap is where a ring drops to the
 * girder below, which slopes the other way. The floor is flat and full width,
 * and runs into the void portal at the left wall, which eats rings.
 *
 * Units are roughly metres for a figure one unit tall. The ledge is stored as
 * the last girder (`ledge: true`) so a climber needs no second kind of floor,
 * and rings, which never go up, simply never meet it.
 */

/** Across: x runs from -HALF to HALF, walls at both ends. */
export const HALF = 7.5
/** From one girder to the next. */
export const STOREY = 3.1
/** Girders including the floor; the king stands on the last of them. */
export const GIRDERS = 6
/** How much lower a girder's downhill end sits than its uphill end. */
export const SLOPE = 0.42
/** The gap at the downhill end of every sloped girder, for rings to fall through. */
export const GAP = 1.5
/** Half the ledge the crown sits on. */
export const LEDGE_HALF = 1.6
/** A girder is drawn this thick, below the line you walk on. */
export const BEAM = 0.3

/** The runner: half its width, and its height. */
export const RUNNER_HALF = 0.24
export const RUNNER_HEIGHT = 1

/** A ring's radius, measured to the outside of the tube. */
export const RING_RADIUS = 0.32

/** Where the king stands, along the top girder from its left wall. */
export const KING_X = -HALF + 1.8

export type Point = { x: number; y: number }

export type Girder = {
  index: number
  /** Left and right ends, x0 < x1, and the height of each. */
  x0: number
  x1: number
  y0: number
  y1: number
  /** The crown's ledge: walkable, never rolled on. */
  ledge?: boolean
}

export type Ladder = {
  x: number
  /** The girder it stands on, and the one it reaches. */
  from: number
  to: number
  bottom: number
  top: number
}

export type Tower = {
  /** 0, 1, 2: which of the round's towers, and how hard it is. */
  index: number
  girders: Girder[]
  ladders: Ladder[]
  /** Where a climber starts and comes back after a fall. */
  start: Point
  king: Point
  crown: Point
  /** The prism, one per tower, on a girder halfway up. */
  prism: Point
  /** Which colourway (./palette) the tower is drawn in. */
  tint: number
}

/** Height of a girder's walking line at x. Outside its span, the nearest end. */
export function surfaceY(girder: Girder, x: number): number {
  const t = Math.min(1, Math.max(0, (x - girder.x0) / (girder.x1 - girder.x0)))
  return girder.y0 + (girder.y1 - girder.y0) * t
}

export function spans(girder: Girder, x: number, margin = 0): boolean {
  return x >= girder.x0 - margin && x <= girder.x1 + margin
}

/** Which way a ring rolls on this girder: +1 right, -1 left. The floor rolls to the portal. */
export function downhill(girder: Girder): number {
  if (girder.y0 === girder.y1) return -1
  return girder.y1 < girder.y0 ? 1 : -1
}

/** The top girder, where the king is. */
export function kingGirder(tower: Tower): Girder {
  return tower.girders[GIRDERS - 1]
}

export function ledgeOf(tower: Tower): Girder {
  return tower.girders[tower.girders.length - 1]
}

/** The ladder within reach of x that leaves this girder going up (or down). */
export function ladderAt(tower: Tower, girder: number, x: number, going: 'up' | 'down', reach = 0.42): Ladder | null {
  for (const ladder of tower.ladders) {
    if ((going === 'up' ? ladder.from : ladder.to) !== girder) continue
    if (Math.abs(ladder.x - x) <= reach) return ladder
  }
  return null
}

/** The highest girder whose line is at or under y at x - what something falling at x lands on. */
export function girderBelow(tower: Tower, x: number, y: number, rolling = false): Girder | null {
  let best: Girder | null = null
  let bestY = -Infinity
  for (const girder of tower.girders) {
    if (rolling && girder.ledge) continue
    if (!spans(girder, x)) continue
    const line = surfaceY(girder, x)
    if (line <= y + 1e-6 && line > bestY) {
      best = girder
      bestY = line
    }
  }
  return best
}

/** How tall the tower is, ledge and crown included: the camera frames this much. */
export function towerHeight(tower: Tower): number {
  return ledgeOf(tower).y0 + 2.2
}
