import type { BlockSpec } from '@/domain/studio/scene'

/**
 * A world, as somewhere to stand: what is floor, what is in the way, what can be
 * climbed on.
 *
 * Read off the blocks rather than drawn by anybody, so every world has a plan,
 * including one somebody is still building.
 */
export interface FloorPlan {
  /** Every block's top face, by `x,z`. Highest last. */
  columns: ReadonlyMap<string, readonly number[]>
  /** The furthest anything reaches, so a stage cannot be carried off the map. */
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number }
}

const cell = (x: number, z: number) => `${Math.round(x)},${Math.round(z)}`

export function planOf(blocks: readonly BlockSpec[]): FloorPlan {
  const columns = new Map<string, number[]>()
  const bounds = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 }
  for (const { x, z, top } of blocks) {
    const key = cell(x, z)
    const column = columns.get(key)
    if (column) column.push(top)
    else columns.set(key, [top])
    bounds.minX = Math.min(bounds.minX, x)
    bounds.maxX = Math.max(bounds.maxX, x)
    bounds.minZ = Math.min(bounds.minZ, z)
    bounds.maxZ = Math.max(bounds.maxZ, z)
  }
  for (const column of columns.values()) column.sort((a, b) => a - b)
  return { columns, bounds }
}

/** How much air a body needs over a surface to be standing on it. */
const HEADROOM = 2

/** How far up or down somebody steps rather than being stopped. */
const STEP = 2

/**
 * What somebody at this spot stands on: the surface nearest the height they were
 * at, or null for a hole or a wall.
 */
export function standingAt(plan: FloorPlan, x: number, z: number, near: number): number | null {
  const column = plan.columns.get(cell(x, z)) ?? []
  const surfaces = column.filter(
    (top, index) =>
      Math.abs(top - near) <= STEP &&
      (column[index + 1] === undefined || column[index + 1]! - top > HEADROOM),
  )
  if (surfaces.length === 0) return null
  return surfaces.reduce((best, top) => (Math.abs(top - near) < Math.abs(best - near) ? top : best))
}

/**
 * The floor of a patch of ground: the height most of it is at.
 *
 * Most rather than the middle, or a stage carried across a living room would
 * jump onto the sofa as it went past.
 */
export function levelAt(
  plan: FloorPlan,
  x: number,
  z: number,
  size: { width: number; depth: number },
  near: number,
): number {
  const votes = new Map<number, number>()
  for (let dx = -size.width / 2; dx <= size.width / 2; dx += 1) {
    for (let dz = -size.depth / 2; dz <= size.depth / 2; dz += 1) {
      const top = standingAt(plan, x + dx, z + dz, near)
      if (top !== null) votes.set(top, (votes.get(top) ?? 0) + 1)
    }
  }
  let level = near
  for (const [top, count] of votes) if (count > (votes.get(level) ?? 0)) level = top
  return level
}

/**
 * The plan as a drawing, seen from above at one floor: three SVG paths.
 *
 * `floor` is walked on, `low` is furniture, `tall` is in the way. What hangs
 * higher than a body is left out - it is a ceiling, and a plan is drawn with the
 * ceiling off.
 */
export function drawn(plan: FloorPlan, level: number): Record<'floor' | 'low' | 'tall', string> {
  const paths = { floor: '', low: '', tall: '' }
  for (const [key, column] of plan.columns) {
    const [x, z] = key.split(',').map(Number) as [number, number]
    const standing = column.findLast((top) => top <= level + HEADROOM + 1)
    if (standing === undefined) continue
    const rise = standing - level
    const kind = rise > 1 ? 'tall' : rise > 0 ? 'low' : 'floor'
    paths[kind] += `M${x - 0.5} ${z - 0.5}h1v1h-1z`
  }
  return paths
}
