import type { Hole, Point } from './hole'

/**
 * Where the fairway ends, as a signed distance.
 *
 * Negative inside, zero on the wall, positive outside: the distance to the
 * nearest bit of centre line minus the half-width there. Everything else is
 * read off this one function - the physics pushes the ball back along its
 * gradient, the floor shader discards where it is positive, and the walls are
 * its zero contour (./outline) - so the picture and the collision are the same
 * shape by construction, curves, bulbs and all.
 *
 * Each sample-to-sample piece is a capsule whose radius slides from one
 * width to the next; the fairway is their union, so the distance is the min.
 */

export function edge(hole: Pick<Hole, 'path' | 'widths'>, x: number, z: number): number {
  const { path, widths } = hole
  let best = Infinity
  for (let index = 0; index < path.length - 1; index += 1) {
    const a = path[index]
    const b = path[index + 1]
    const ex = b.x - a.x
    const ez = b.z - a.z
    const span = ex * ex + ez * ez
    let t = span > 0 ? ((x - a.x) * ex + (z - a.z) * ez) / span : 0
    t = t < 0 ? 0 : t > 1 ? 1 : t
    const dx = x - (a.x + ex * t)
    const dz = z - (a.z + ez * t)
    const distance = Math.sqrt(dx * dx + dz * dz) - (widths[index] + (widths[index + 1] - widths[index]) * t)
    if (distance < best) best = distance
  }
  return best
}

const EPSILON = 0.01

/** The outward direction of the nearest wall, unit length, written into `out`. */
export function edgeNormal(hole: Pick<Hole, 'path' | 'widths'>, x: number, z: number, out: Point): Point {
  const gx = edge(hole, x + EPSILON, z) - edge(hole, x - EPSILON, z)
  const gz = edge(hole, x, z + EPSILON) - edge(hole, x, z - EPSILON)
  const length = Math.hypot(gx, gz) || 1
  out.x = gx / length
  out.z = gz / length
  return out
}

/** Signed distance to the nearest pit's rim: negative over the void. */
export function pitEdge(hole: Pick<Hole, 'pits'>, x: number, z: number): number {
  let best = Infinity
  for (const pit of hole.pits) {
    const distance = Math.hypot(x - pit.x, z - pit.z) - pit.r
    if (distance < best) best = distance
  }
  return best
}

/** The sample of the centre line nearest a point: "how far along am I". */
export function nearestSample(hole: Pick<Hole, 'path'>, x: number, z: number): number {
  let best = Infinity
  let found = 0
  hole.path.forEach((point, index) => {
    const distance = (point.x - x) ** 2 + (point.z - z) ** 2
    if (distance < best) {
      best = distance
      found = index
    }
  })
  return found
}
