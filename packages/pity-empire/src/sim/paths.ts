import { gridOf } from './grid'
import { cell, landOf, SIDE, TREE, VOID } from './land'
import type { Planet } from './state'

/**
 * Which way to walk, from everywhere to one place.
 *
 * A field rather than a route: worked out once from the goal outwards, and then
 * a hundred troops only look at the cell they are on. Your own people go round
 * your buildings and through your gates. An enemy may walk *through* a building
 * at a price, which is how a siege decides by itself whether the way round is
 * shorter than the hole in the wall.
 */
export type Field = Float32Array

export const NEVER = 1e6
const BREACH = 9

const kept = new WeakMap<Planet, { built: number; fields: Map<number, Field> }>()

export function fieldTo(planet: Planet, friend: boolean, goal: number): Field {
  let cache = kept.get(planet)
  if (!cache || cache.built !== planet.built) kept.set(planet, (cache = { built: planet.built, fields: new Map() }))
  const key = goal * 2 + (friend ? 1 : 0)
  let field = cache.fields.get(key)
  if (!field) {
    if (cache.fields.size > 160) cache.fields.clear()
    cache.fields.set(key, (field = spread(planet, friend, goal)))
  }
  return field
}

/** What a step onto a cell costs somebody. NEVER is a wall, BREACH and up a wall that is theirs to break. */
export function costOf(planet: Planet, friend: boolean, index: number): number {
  const land = landOf(planet)[index]
  if (land === VOID) return NEVER
  const there = gridOf(planet).at[index]
  if (!there) return land === TREE ? 1.5 : 1
  const { kind } = planet.buildings[there - 1]
  if (kind === 'street') return 0.6
  if (!friend) return BREACH
  return kind === 'gate' ? 1 : NEVER
}

export const STEPS: readonly [number, number, number][] = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42],
]

function spread(planet: Planet, friend: boolean, goal: number): Field {
  const field = new Float32Array(SIDE * SIDE).fill(NEVER)
  field[goal] = 0
  const heap: number[] = [goal]
  const cost = new Float32Array(SIDE * SIDE)
  for (let index = 0; index < cost.length; index += 1) cost[index] = costOf(planet, friend, index)
  // A goal inside a building of your own is that building's door.
  const inner = gridOf(planet).at[goal]
  if (inner) for (let index = 0; index < cost.length; index += 1) if (gridOf(planet).at[index] === inner && cost[index] >= BREACH) cost[index] = 1

  while (heap.length > 0) {
    const at = pop(heap, field)
    const x = at % SIDE
    const y = (at - x) / SIDE
    for (const [dx, dy, far] of STEPS) {
      const nx = x + dx
      const ny = y + dy
      if (nx < 0 || ny < 0 || nx >= SIDE || ny >= SIDE) continue
      const next = cell(nx, ny)
      if (cost[next] >= NEVER) continue
      // No squeezing between two corners.
      if (dx !== 0 && dy !== 0 && (cost[cell(nx, y)] >= BREACH || cost[cell(x, ny)] >= BREACH)) continue
      // Walking *from* next *to* at: what is paid is the cell being stepped onto.
      const reach = field[at] + Math.max(0.6, cost[at]) * far
      if (reach < field[next]) {
        field[next] = reach
        push(heap, field, next)
      }
    }
  }
  return field
}

function push(heap: number[], by: Field, value: number): void {
  heap.push(value)
  let index = heap.length - 1
  while (index > 0) {
    const up = (index - 1) >> 1
    if (by[heap[up]] <= by[heap[index]]) break
    ;[heap[up], heap[index]] = [heap[index], heap[up]]
    index = up
  }
}

function pop(heap: number[], by: Field): number {
  const top = heap[0]
  const last = heap.pop()!
  if (heap.length === 0) return top
  heap[0] = last
  let index = 0
  for (;;) {
    const left = index * 2 + 1
    if (left >= heap.length) return top
    const right = left + 1
    const least = right < heap.length && by[heap[right]] < by[heap[left]] ? right : left
    if (by[heap[index]] <= by[heap[least]]) return top
    ;[heap[index], heap[least]] = [heap[least], heap[index]]
    index = least
  }
}
