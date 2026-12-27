/**
 * The lane, measured in lane widths.
 *
 * One unit is the width of the playing surface (41.5 inches on a real lane),
 * x runs across it with 0 on the centre board and positive to the bowler's
 * right, y runs away from the bowler with 0 on the foul line.
 *
 * Everything round - ball, pins, the gap between pins - is at its true size
 * against that width, because that is what decides whether a ball fits
 * between two pins and that is the whole game. The *length* is not: a real
 * lane is seventeen widths long, which on a phone would make the pins a row of
 * dots. Squashed to under six it still reads as a lane, and the only thing
 * that changes is how long the ball takes to get there.
 */

/** Half the playing surface. Past this a ball drops into the gutter. */
export const LANE_HALF = 0.5
/** Outer edge of the gutters, and of the kickback walls beside the pin deck. */
export const GUTTER_OUT = 0.66
/** Middle of a gutter channel, where a gutter ball rides. */
export const GUTTER_MID = (LANE_HALF + GUTTER_OUT) / 2

/** The head pin. */
export const HEAD_PIN = 4.85
/** Pin centre to pin centre, the same along a row and along a diagonal. */
export const PIN_STEP = 12 / 41.5
/** Row to row: the height of that equilateral triangle. */
export const ROW_STEP = PIN_STEP * Math.sin(Math.PI / 3)
/** Where the lane becomes the pin deck: lighter boards, and walls at the side. */
export const DECK = HEAD_PIN - 0.32
/** The end of the deck. Past it is the pit, and nothing comes back. */
export const PIT = HEAD_PIN + 3 * ROW_STEP + 0.3
/** Where the oil runs out and a spinning ball starts to bite. */
export const BACK_END = 2.9
/** Where the ball waits to be picked up, a little behind the foul line. */
export const APPROACH_Y = -0.28

/** An 8.5 inch ball. */
export const BALL_R = 4.25 / 41.5
/** A standing pin seen from above is its belly: 4.77 inches across. */
export const PIN_R = 2.38 / 41.5
/**
 * A fallen pin is a capsule: its belly's radius, and a spine long enough to
 * make it about fifteen inches end to end. Lying down is when a pin does its
 * work - a long thing tumbling across the deck clears neighbours a round one
 * would roll straight past.
 */
export const PIN_FALLEN_R = 0.052
export const PIN_HALF = 0.125

export interface Spot {
  /** 1 to 10, the way the pins are numbered on every scoresheet. */
  n: number
  x: number
  y: number
}

/**
 * The rack, in pin order: 1 at the front, then each row left to right.
 *
 * Numbered the way bowlers number them, so that a 7-10 is the 7-10 and a
 * message about a split can name it.
 */
export const RACK: readonly Spot[] = (() => {
  const spots: Spot[] = []
  let n = 1
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i <= row; i++) {
      spots.push({ n: n++, x: (i - row / 2) * PIN_STEP, y: HEAD_PIN + row * ROW_STEP })
    }
  }
  return spots
})()

/** Where the ball may stand on the approach: on the lane, never over a gutter. */
export const AIM_LIMIT = LANE_HALF - BALL_R
