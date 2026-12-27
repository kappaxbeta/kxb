/**
 * The lane, measured.
 *
 * Every number here is the regulation one, in metres, and that is not pedantry:
 * the game is wearable, and in a headset scale is the one thing nobody can be
 * talked out of noticing. A lane that is "about right" on a laptop is a lane
 * that feels like a corridor or a toy the moment you stand on it, so the
 * physics, the drawing and the VR rig all read their sizes from here.
 *
 * Axes: x across the lane (0 is the middle board), z down it, y up. The foul
 * line is z = 0 and the pins are toward −z, which is where a three.js camera
 * looks by default - so "down the lane" and "forward" are the same direction
 * everywhere in this folder.
 */

/** 41½ inches, gutter edge to gutter edge. */
export const LANE_WIDTH = 1.0541
export const LANE_HALF = LANE_WIDTH / 2
/** 39 boards make up the width; the shader draws them and the arrows sit on them. */
export const BOARDS = 39
export const BOARD = LANE_WIDTH / BOARDS

/** Foul line to the centre of the head pin: 60 feet. */
export const HEAD_PIN_Z = -18.288
/** And the deck behind it, to the edge of the pit. */
export const PIT_Z = HEAD_PIN_Z - 0.868
/** The approach behind the foul line, where you stand. */
export const APPROACH = 4.6

/** Gutters are half-pipes this wide, one either side. */
export const GUTTER_RADIUS = 0.118
/** The kickback plates flanking the deck - what turns a pin into a messenger. */
export const KICKBACK_X = LANE_HALF + GUTTER_RADIUS * 2 + 0.01

/** The ball: 8.5 inch diameter, a fifteen-pounder. */
export const BALL_RADIUS = 0.1085
export const BALL_MASS = 6.8

/** The pin: 15 inches tall, widest at the belly, three and a half pounds. */
export const PIN_HEIGHT = 0.381
export const PIN_BELLY = 0.0605
export const PIN_MASS = 1.55
/** Where its weight is, from the base. Low, which is why a pin wobbles before it goes. */
export const PIN_CENTRE = 0.15

/** Pins are 12 inches apart, centre to centre, in an equilateral triangle. */
const SPACING = 0.3048
const ROW = SPACING * Math.sin(Math.PI / 3)

/**
 * Where each of the ten stands, numbered the way every bowler numbers them:
 * 1 at the front, 7 and 10 in the back corners.
 */
export const RACK: readonly { x: number; z: number }[] = (() => {
  const spots: { x: number; z: number }[] = []
  for (let row = 0; row < 4; row += 1) {
    for (let index = 0; index <= row; index += 1) {
      spots.push({ x: (index - row / 2) * SPACING, z: HEAD_PIN_Z - row * ROW })
    }
  }
  return spots
})()

/** Gravity, for the ball dropped from a hand and the pins going over. */
export const GRAVITY = 9.81
