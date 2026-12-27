import { at, FLOOR, HIGH, inside, WIDE, type Plan, type Spot } from './plan'

/** Finding the way: how far every tile is from one of them, and walking down that. */

const SIDES: readonly (readonly [number, number])[] = [[1, 0], [0, 1], [-1, 0], [0, -1]]
export type Field = Int16Array
export const FAR = 32000

/** Steps from everywhere to `goal`. Doors are ways through, locked or not: a guard has the keys. */
export function fieldTo(plan: Plan, goal: Spot, shut: (tile: number) => boolean = () => false): Field {
  const field = new Int16Array(WIDE * HIGH).fill(FAR)
  const line = [at(goal.x, goal.y)]
  field[line[0]] = 0
  for (let head = 0; head < line.length; head += 1) {
    const tile = line[head]
    const x = tile % WIDE
    const y = (tile - x) / WIDE
    for (const [dx, dy] of SIDES) {
      if (!inside(x + dx, y + dy)) continue
      const next = at(x + dx, y + dy)
      if (field[next] !== FAR || plan.tiles[next] !== FLOOR || shut(next)) continue
      field[next] = field[tile] + 1
      line.push(next)
    }
  }
  return field
}

/** The next tile downhill, keeping straight on where that is as short: people do, and it looks it. */
export function downhill(field: Field, from: Spot, facing: Spot): Spot {
  const here = field[at(from.x, from.y)]
  let best = from
  for (const [dx, dy] of SIDES) {
    if (!inside(from.x + dx, from.y + dy) || field[at(from.x + dx, from.y + dy)] >= here) continue
    if (best === from || (dx === facing.x && dy === facing.y)) best = { x: from.x + dx, y: from.y + dy }
  }
  return best
}

export function walk(plan: Plan, from: Spot, to: Spot, shut?: (tile: number) => boolean): Spot[] | null {
  const field = fieldTo(plan, to, shut)
  if (field[at(from.x, from.y)] === FAR) return null
  const path: Spot[] = []
  let here = from
  let facing = { x: 0, y: 0 }
  while (field[at(here.x, here.y)] > 0) {
    const next = downhill(field, here, facing)
    facing = { x: next.x - here.x, y: next.y - here.y }
    path.push(next)
    here = next
  }
  return path
}
