/**
 * What a hole is, as data.
 *
 * A hole is a centre line with a half-width at every sample - the fairway is
 * everything closer to the line than that - plus hills, plus the things that
 * sit on it. Nothing here is a mesh: the walls, the floor and the physics are
 * all read off the same line (./shape), so what you see and what the ball
 * hits cannot disagree.
 *
 * Units are metres, y is up, and the course lives in x/z. The ball is three
 * times a real one so a phone can see it; the cup is scaled with it.
 */

export type Point = { x: number; z: number }

/** A round post the ball bounces off, harder than it hit. */
export type Bumper = Point & { r: number }

/** A hole in the floor through to the void. Falling in costs a stroke. */
export type Pit = Point & { r: number }

/** A strip that shoves the ball along (dx, dz). */
export type Pad = Point & {
  dx: number
  dz: number
  length: number
  width: number
}

/** A bar turning about its middle, `arm` long each way: the windmill. */
export type Spinner = Point & { arm: number; speed: number; phase: number }

/** One sine across the whole field. */
export type Wave = { kx: number; kz: number; amp: number; phase: number }

/** A round hill (amp > 0) or bowl (amp < 0). */
export type Mound = Point & { r: number; amp: number }

export type Hole = {
  /** 1..9. */
  number: number
  par: number
  /** The centre line, sampled every SAMPLE metres. */
  path: Point[]
  /** Half-width of the fairway at each sample of `path`. */
  widths: number[]
  tee: Point
  cup: Point
  /** Sample indices of the tee and cup, for "which way is forward". */
  teeAt: number
  cupAt: number
  /** Metres of centre line from tee to cup. */
  length: number
  tilt: Point
  waves: Wave[]
  mounds: Mound[]
  /** Unflattened ground height at the tee and the cup: both are levelled to it. */
  teeHeight: number
  cupHeight: number
  bumpers: Bumper[]
  pits: Pit[]
  pads: Pad[]
  spinners: Spinner[]
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number }
  /** Which of the palette's colourways this hole wears. */
  tint: number
}

export const HOLES = 9
export const SAMPLE = 0.2
export const BALL_RADIUS = 0.07
export const CUP_RADIUS = 0.13
/** The windmill's bar is a capsule this thick. */
export const BAR_RADIUS = 0.05
