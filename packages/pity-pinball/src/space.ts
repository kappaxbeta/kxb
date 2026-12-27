/**
 * Where the flat table goes in the 3D world.
 *
 * The physics works in table units with `y` up the table (./table). The
 * scene puts the table flat on the world's XZ plane with the drain toward the
 * camera: table `x` is world `x`, table `y` is world `-z`, and height off the
 * glass is world `y`. One function so that mapping is written exactly once -
 * every mesh that stands on the table places itself through it.
 *
 * The pitch a real table has is not modelled in the picture: the camera sits
 * where a player's eyes would be, and tilting the glass as well only makes
 * the top of the table harder to see on a phone.
 */

export function at(x: number, y: number, height = 0): [number, number, number] {
  return [x, height, -y]
}

/** A table angle (anticlockwise from +x, in table space) as a rotation about world Y. */
export function yaw(angle: number): number {
  return angle
}

/** The middle of everything worth looking at: playfield, lane and arch. */
export const TABLE_CENTRE = { x: 0.4, y: 9.6 }
