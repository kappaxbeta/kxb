/**
 * The sea, in sea units: y is zero at the waterline, positive is down.
 *
 * It is as wide as the screen and a good deal deeper, and ./camera follows the
 * hook. What stays the same from screen to screen is the *area* you can see at
 * once, so a fish is as easy to make out on a phone as on a monitor: a phone
 * sees a narrow, tall piece of water, a monitor a wide, shallow one. The depth
 * never changes, because how long the way down takes is part of the rules.
 */
export interface Sea {
  w: number
  /** How much height the screen shows. The rules never read it; the camera does. */
  h: number
}

export const DEPTH = 620

const AREA = 86_400
const NARROWEST = 0.42
const WIDEST = 2.6

export function seaFor(width: number, height: number): Sea {
  const shape = width / Math.max(height, 1)
  const kept = Math.max(NARROWEST, Math.min(WIDEST, shape))
  const w = Math.sqrt(AREA * kept)
  const h = AREA / w
  // Past the limits it shows more sea rather than smaller fish, so there is never a margin.
  return shape > kept ? { w: h * shape, h } : { w, h: w / shape }
}

/** The pier: how far out it goes, how high its boards are, and where the rod ends. */
export const PIER = 46
export const DECK = -11
export const TIP = { x: PIER + 20, y: -36 } as const
/** Where a caught fish ends up. */
export const BUCKET = { x: PIER - 13, y: DECK - 6 } as const

/** Where a cast of this power, 0 to 1, comes down. */
export function castTo(sea: Sea, power: number): number {
  const near = TIP.x + 12
  return near + (Math.max(near, sea.w - 16) - near) * Math.max(0, Math.min(1, power))
}

/** Sea units in a metre, for signs and for bragging. */
export const METRE = 10
