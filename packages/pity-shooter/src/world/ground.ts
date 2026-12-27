import { landOf, RIM, type Land } from './land'

/**
 * The land, sampled onto a grid, and the only answer to "how high is it here".
 *
 * The mesh is these samples and the feet read these samples, split along the
 * same diagonal, so nobody ever floats over a dip the triangles cut off. The
 * grid is 1 m, which is one lookup for a foot and 33 thousand triangles for a
 * graphics card - nothing, to either.
 */

/** Cells along one side. The grid covers -HALF..HALF in x and z. */
export const CELLS = 128
export const HALF = CELLS / 2
const ROW = CELLS + 1

export type Ground = { heights: Float32Array; low: number; high: number }

export type Point = { x: number; z: number }
export type Vec = { x: number; y: number; z: number }

export function sampleGround(seed: number, land: Land): Ground {
  const at = landOf(seed, land)
  const heights = new Float32Array(ROW * ROW)
  let low = Infinity
  let high = -Infinity
  for (let row = 0; row < ROW; row += 1) {
    for (let column = 0; column < ROW; column += 1) {
      const x = column - HALF
      const z = row - HALF
      const height = at(x, z)
      heights[row * ROW + column] = height
      if (x * x + z * z < RIM * RIM) {
        low = Math.min(low, height)
        high = Math.max(high, height)
      }
    }
  }
  return { heights, low, high }
}

export function heightAt(ground: Ground, x: number, z: number): number {
  const gx = Math.min(CELLS - 1e-4, Math.max(0, x + HALF))
  const gz = Math.min(CELLS - 1e-4, Math.max(0, z + HALF))
  const column = Math.floor(gx)
  const row = Math.floor(gz)
  const fx = gx - column
  const fz = gz - row
  const at = row * ROW + column
  const { heights } = ground
  const right = heights[at + 1]
  const below = heights[at + ROW]
  // The diagonal runs right-to-below, as in the mesh (../scene/ground).
  if (fx + fz < 1) {
    const here = heights[at]
    return here + (right - here) * fx + (below - here) * fz
  }
  const far = heights[at + ROW + 1]
  return far + (below - far) * (1 - fx) + (right - far) * (1 - fz)
}

const REACH = 0.6

/** Rise per metre in x and in z, written into `out`. Taken over a foot's width, so one pebble is not a cliff. */
export function slopeAt(ground: Ground, x: number, z: number, out: Point): Point {
  out.x = (heightAt(ground, x + REACH, z) - heightAt(ground, x - REACH, z)) / (2 * REACH)
  out.z = (heightAt(ground, x, z + REACH) - heightAt(ground, x, z - REACH)) / (2 * REACH)
  return out
}

const scratch: Point = { x: 0, z: 0 }

/** How steep it is here, as rise per metre straight uphill. */
export function steepness(ground: Ground, x: number, z: number): number {
  slopeAt(ground, x, z, scratch)
  return Math.sqrt(scratch.x * scratch.x + scratch.z * scratch.z)
}

/** Steeper than this and feet slide. A little over fifty degrees. */
export const TOO_STEEP = 1.25
