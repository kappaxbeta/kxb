import { BUILDINGS } from './buildings'
import { cell, SIDE } from './land'
import type { Building, Planet } from './state'

/**
 * What stands on which cell, worked out from the list of buildings.
 *
 * Kept beside the state and never in it. `planet.built` counts every change,
 * so a grid knows when it is old, and a planet that came out of a save simply
 * has none yet.
 */
export type Grid = {
  built: number
  /** Per cell: a place in `planet.buildings` plus one, or zero. */
  at: Uint16Array
  /** Buildings a street joins to the citadel, by id. */
  joined: Set<number>
}

const grids = new WeakMap<Planet, Grid>()

export function gridOf(planet: Planet): Grid {
  const have = grids.get(planet)
  if (have && have.built === planet.built) return have
  const at = new Uint16Array(SIDE * SIDE)
  planet.buildings.forEach((building, index) => {
    eachCell(building, (x, y) => void (at[cell(x, y)] = index + 1))
  })
  const grid = { built: planet.built, at, joined: join(planet, at) }
  grids.set(planet, grid)
  return grid
}

export const standing = (planet: Planet, x: number, y: number): Building | undefined => {
  if (x < 0 || y < 0 || x >= SIDE || y >= SIDE) return undefined
  const index = gridOf(planet).at[cell(x, y)]
  return index ? planet.buildings[index - 1] : undefined
}

export function eachCell(building: { kind: Building['kind']; x: number; y: number }, visit: (x: number, y: number) => void): void {
  const { size } = BUILDINGS[building.kind]
  for (let y = building.y; y < building.y + size; y += 1) for (let x = building.x; x < building.x + size; x += 1) visit(x, y)
}

export const centre = (building: { kind: Building['kind']; x: number; y: number }): [number, number] => {
  const half = BUILDINGS[building.kind].size / 2
  return [building.x + half, building.y + half]
}

/** Runs along the streets from the citadel and notes every door it passes. */
function join(planet: Planet, at: Uint16Array): Set<number> {
  const joined = new Set<number>()
  const keep = planet.buildings.find((one) => one.kind === 'keep')
  if (!keep) return joined
  joined.add(keep.id)
  const queue: [number, number][] = []
  eachCell(keep, (x, y) => void queue.push([x, y]))
  const seen = new Uint8Array(at.length)
  for (let head = 0; head < queue.length; head += 1) {
    const [x, y] = queue[head]
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx
      const ny = y + dy
      if (nx < 0 || ny < 0 || nx >= SIDE || ny >= SIDE) continue
      const index = cell(nx, ny)
      if (seen[index] || !at[index]) continue
      seen[index] = 1
      const next = planet.buildings[at[index] - 1]
      joined.add(next.id)
      if (next.kind === 'street' || next.kind === 'gate') queue.push([nx, ny])
    }
  }
  return joined
}
