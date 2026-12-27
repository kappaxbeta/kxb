/**
 * The playfield, in field units.
 *
 * One unit is one pixel of the sprites in ./sprites, so the whole game is laid
 * out on a 224 x 256 board - an upright arcade screen - and ./view scales it
 * to whatever glass it lands on. x runs right, y runs down. Everything that
 * moves, collides or scores is measured here; nothing in this folder outside
 * ./view and the draw files knows what a CSS pixel is.
 */

export const FIELD_W = 224
export const FIELD_H = 256

/** The cannon: its top edge, its size, and how fast it slides. */
export const SHIP_Y = 228
export const SHIP_W = 13
export const SHIP_H = 8
export const SHIP_SPEED = 96
/** How far from the walls the cannon's centre may go. */
export const SHIP_MARGIN = 10

/** Where the sun sits on the floor - the horizon, in field units. */
export const HORIZON_Y = 210

/** The formation: columns, rows, and the cell each alien stands in. */
export const COLS = 9
export const ROWS = 5
export const CELL_W = 18
export const CELL_H = 15
/** How far a march step moves sideways, and how far down at a wall. */
export const STEP_X = 2
export const STEP_DOWN = 8
/** The walls the formation turns at. */
export const WALL = 6
/** Top of the formation on wave one; each later wave starts one step lower, five at most. */
export const FORMATION_TOP = 46

/** Shots: yours go up, theirs come down. Lengths are what is drawn and what hits. */
export const SHOT_SPEED = 250
export const SHOT_LEN = 5
export const BOMB_LEN = 6

/** The prism that crosses the top now and then. */
export const PRISM_Y = 26
export const PRISM_SPEED = 44

/** The shields, a row of four crystals above the cannon. */
export const SHIELD_TOP = 188
export const SHIELD_W = 22
export const SHIELD_H = 14
export const SHIELD_COUNT = 4
