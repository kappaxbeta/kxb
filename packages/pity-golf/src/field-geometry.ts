import * as THREE from 'three'
import { BALL_RADIUS, type Hole } from './hole'
import { contour, type Grid } from './outline'
import { edge, pitEdge } from './shape'
import { height } from './terrain'

/**
 * The hole as triangles: a floor and the walls round it.
 *
 * The floor is a regular grid over the hole's bounds, kept only where a cell
 * touches the fairway, with the signed distance to the wall (and to the
 * nearest pit) carried on every vertex. The fragment shader throws away
 * whatever is outside, so the edge is as smooth as the interpolation, not as
 * jagged as the grid.
 *
 * The walls stand on the zero contour of that same grid: a thin bright rail
 * above the floor and a tall skirt hanging below it, so the course reads as a
 * slab floating in the void rather than a sticker on it.
 */

const STEP = 0.12
/** How far the rail stands above the floor, and the skirt hangs below. */
export const RAIL = BALL_RADIUS * 1.5
export const SKIRT = 0.9

function sample(hole: Hole): Grid {
  const { minX, maxX, minZ, maxZ } = hole.bounds
  const columns = Math.ceil((maxX - minX) / STEP) + 1
  const rows = Math.ceil((maxZ - minZ) / STEP) + 1
  const values = new Float32Array(columns * rows)
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < columns; i += 1) values[j * columns + i] = edge(hole, minX + i * STEP, minZ + j * STEP)
  }
  return { minX, minZ, step: STEP, columns, rows, values }
}

export type Field = {
  floor: THREE.BufferGeometry
  walls: THREE.BufferGeometry
}

export function buildField(hole: Hole): Field {
  const grid = sample(hole)
  const { minX, minZ, columns, rows, values } = grid

  const positions = new Float32Array(columns * rows * 3)
  const pits = new Float32Array(columns * rows)
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < columns; i += 1) {
      const index = j * columns + i
      const x = minX + i * STEP
      const z = minZ + j * STEP
      positions[index * 3] = x
      positions[index * 3 + 1] = height(hole, x, z)
      positions[index * 3 + 2] = z
      pits[index] = hole.pits.length ? pitEdge(hole, x, z) : 10
    }
  }

  const indices: number[] = []
  for (let j = 0; j < rows - 1; j += 1) {
    for (let i = 0; i < columns - 1; i += 1) {
      const a = j * columns + i
      const b = a + 1
      const c = a + columns + 1
      const d = a + columns
      if (Math.min(values[a], values[b], values[c], values[d]) >= 0) continue
      indices.push(a, d, b, b, d, c)
    }
  }

  const floor = new THREE.BufferGeometry()
  floor.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  floor.setAttribute('aEdge', new THREE.BufferAttribute(values, 1))
  floor.setAttribute('aPit', new THREE.BufferAttribute(pits, 1))
  floor.setIndex(indices)
  floor.computeVertexNormals()

  // Walls: one quad per contour segment, from the skirt's foot to the rail's top.
  const segments = contour(grid)
  const wallPositions: number[] = []
  const rise: number[] = []
  const wallIndices: number[] = []
  for (let k = 0; k < segments.length; k += 4) {
    const [x0, z0, x1, z1] = segments.slice(k, k + 4)
    const h0 = height(hole, x0, z0)
    const h1 = height(hole, x1, z1)
    const base = wallPositions.length / 3
    wallPositions.push(x0, h0 - SKIRT, z0, x0, h0 + RAIL, z0, x1, h1 + RAIL, z1, x1, h1 - SKIRT, z1)
    rise.push(0, 1, 1, 0)
    wallIndices.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const walls = new THREE.BufferGeometry()
  walls.setAttribute('position', new THREE.Float32BufferAttribute(wallPositions, 3))
  walls.setAttribute('aRise', new THREE.Float32BufferAttribute(rise, 1))
  walls.setIndex(wallIndices)

  return { floor, walls }
}
