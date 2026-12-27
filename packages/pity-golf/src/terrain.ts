import type { Hole, Point } from './hole'

/**
 * How high the ground is.
 *
 * A gentle tilt, a few sines laid across the whole field, and some round hills
 * and bowls - all closed-form, so the physics can ask for a slope anywhere
 * without a heightmap to sample, and the mesh is simply this function at every
 * vertex.
 *
 * The tee and the cup are levelled: a ball has to be able to sit still where
 * you put it down, and a cup on a slope is a cup nobody can stop in. Both
 * blend back into the hills over a metre or so, so there is no step.
 */

export function rawHeight(hole: Pick<Hole, 'tilt' | 'waves' | 'mounds'>, x: number, z: number): number {
  let height = hole.tilt.x * x + hole.tilt.z * z
  for (const wave of hole.waves) height += wave.amp * Math.sin(wave.kx * x + wave.kz * z + wave.phase)
  for (const mound of hole.mounds) {
    const d2 = (x - mound.x) ** 2 + (z - mound.z) ** 2
    height += mound.amp * Math.exp(-d2 / (mound.r * mound.r))
  }
  return height
}

function smooth(edge0: number, edge1: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

export function height(hole: Hole, x: number, z: number): number {
  let h = rawHeight(hole, x, z)
  const fromCup = smooth(0.45, 1.7, Math.hypot(x - hole.cup.x, z - hole.cup.z))
  h = hole.cupHeight + (h - hole.cupHeight) * fromCup
  const fromTee = smooth(0.3, 1.2, Math.hypot(x - hole.tee.x, z - hole.tee.z))
  h = hole.teeHeight + (h - hole.teeHeight) * fromTee
  return h
}

const EPSILON = 0.01

/** The gradient of the ground (rise per metre in x and in z), written into `out`. */
export function slope(hole: Hole, x: number, z: number, out: Point): Point {
  out.x = (height(hole, x + EPSILON, z) - height(hole, x - EPSILON, z)) / (2 * EPSILON)
  out.z = (height(hole, x, z + EPSILON) - height(hole, x, z - EPSILON)) / (2 * EPSILON)
  return out
}
