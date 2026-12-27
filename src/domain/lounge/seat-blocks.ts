/**
 * Blocks you can sit on.
 *
 * A couch was a blueprint and only a blueprint: summoned from the thingiverse,
 * which is a flag and a tier away from most spaces. So a free space - and the
 * phone, which builds with blocks and nothing else - had no way to put down
 * anything to sit on. These are the same couch as a block: on the Props shelf,
 * placed and broken like a crate, stored in the log as a model id.
 *
 * Sitting on one is the thingiverse's machinery, borrowed rather than copied.
 * Each block carries the `use` the starter couch carries (three places along
 * the cushion, the rig's own chair clips), and the lounge hands a couch block
 * to the seat code as if it were a thing standing in that cell - see
 * `seatThings` in the lounge. The phone is told the same way, as a `WorldThing`
 * with a `use` and no pieces, since the block itself is already drawn.
 *
 * A block cannot be turned, so the turn is in the id: four files, baked from one
 * model by `scripts/make-seat-blocks.ts`. Placed ids live in the log forever,
 * so these are append-only like every other palette id.
 */

import type { UseSpec } from '@/domain/thingiverse/blueprint'

export interface SeatBlock {
  /** The model it was baked from, under public/ and without the extension. */
  source: string
  /**
   * The same model as the thingiverse names it - what the HUD's chip looks up
   * a picture by when you stand next to one.
   */
  model: string
  /** Quarter turns, front along +z at 0 - a thing's `facing`. */
  facing: number
  use: UseSpec
}

/**
 * The starter couch's seats, word for word (see `starters.ts`, "couch").
 *
 * The block is drawn at exactly the size the starter is - both packs are two
 * authored units to the cell - so the seats that fit one fit the other: three
 * along the cushion at its height, each a place for somebody's *feet*. All
 * three are inside the block's own cell, which is what lets the couch be a
 * one-cell block even though the model overhangs it by a quarter each side.
 */
const COUCH_USE: UseSpec = {
  enter: 'chair-down',
  loop: 'chair',
  leave: 'chair-up',
  seats: [
    { x: -0.45, y: 0.3, z: 0.05 },
    { x: 0, y: 0.3, z: 0.05 },
    { x: 0.45, y: 0.3, z: 0.05 },
  ],
  inputs: [],
}

const COUCH = { source: 'tinyXO/livingroom/couch_A_blue', model: 'livingroom/couch_A_blue' }

export const SEAT_BLOCKS: Readonly<Record<string, SeatBlock>> = {
  couch: { ...COUCH, facing: 0, use: COUCH_USE },
  couch_quarter_turn: { ...COUCH, facing: 1, use: COUCH_USE },
  couch_half_turn: { ...COUCH, facing: 2, use: COUCH_USE },
  couch_three_quarter_turn: { ...COUCH, facing: 3, use: COUCH_USE },
}

/** The ids, in shelf order. The palette spreads these into its props. */
export const SEAT_BLOCK_IDS = [
  'couch',
  'couch_quarter_turn',
  'couch_half_turn',
  'couch_three_quarter_turn',
] as const

/** What sitting on this block means, or null for every block you cannot. */
export function seatBlock(model: string): SeatBlock | null {
  return Object.hasOwn(SEAT_BLOCKS, model) ? SEAT_BLOCKS[model] : null
}

/**
 * The id a seat block goes by when it is treated as a thing.
 *
 * Prefixed so it can never be mistaken for a thing's row id (a uuid), which is
 * what keeps every thing-only verb - carry, take, claim - off it: those look the
 * id up among real things and find nothing.
 */
export function seatBlockId(cell: { x: number; y: number; z: number }): string {
  return `block:${cell.x},${cell.y},${cell.z}`
}

export function isSeatBlockId(id: string): boolean {
  return id.startsWith('block:')
}
