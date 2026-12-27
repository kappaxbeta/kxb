/**
 * Marching squares: where a sampled field crosses zero, as line segments.
 *
 * The walls are drawn along the fairway's zero contour, and that contour is
 * found on the very grid the floor is built from, with the same linear
 * interpolation the GPU uses between the floor's vertices - so the wall sits
 * exactly where the floor stops being drawn, with no gap and no overhang.
 *
 * Returns flat [x0, z0, x1, z1, ...]. Saddles pick one diagonal; at this grid
 * size nobody can tell which.
 */

export type Grid = {
  minX: number
  minZ: number
  step: number
  columns: number
  rows: number
  values: Float32Array
}

export function contour(grid: Grid): number[] {
  const { minX, minZ, step, columns, rows, values } = grid
  const out: number[] = []
  const at = (i: number, j: number) => values[j * columns + i]

  for (let j = 0; j < rows - 1; j += 1) {
    for (let i = 0; i < columns - 1; i += 1) {
      const a = at(i, j) // (x0, z0)
      const b = at(i + 1, j) // (x1, z0)
      const c = at(i + 1, j + 1) // (x1, z1)
      const d = at(i, j + 1) // (x0, z1)
      const mask = (a < 0 ? 1 : 0) | (b < 0 ? 2 : 0) | (c < 0 ? 4 : 0) | (d < 0 ? 8 : 0)
      if (mask === 0 || mask === 15) continue

      const x0 = minX + i * step
      const z0 = minZ + j * step
      // Crossing points on the four sides: bottom (a-b), right (b-c), top (d-c), left (a-d).
      const bottom = () => [x0 + (a / (a - b)) * step, z0]
      const right = () => [x0 + step, z0 + (b / (b - c)) * step]
      const top = () => [x0 + (d / (d - c)) * step, z0 + step]
      const left = () => [x0, z0 + (a / (a - d)) * step]

      const pairs: (() => number[])[][] = {
        1: [[left, bottom]],
        2: [[bottom, right]],
        3: [[left, right]],
        4: [[right, top]],
        5: [
          [left, top],
          [bottom, right],
        ],
        6: [[bottom, top]],
        7: [[left, top]],
        8: [[top, left]],
        9: [[top, bottom]],
        10: [
          [bottom, left],
          [top, right],
        ],
        11: [[top, right]],
        12: [[right, left]],
        13: [[right, bottom]],
        14: [[bottom, left]],
      }[mask] as (() => number[])[][]

      for (const [from, to] of pairs) out.push(...from(), ...to())
    }
  }
  return out
}
