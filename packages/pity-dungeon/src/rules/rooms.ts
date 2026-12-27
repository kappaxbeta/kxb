import { BEASTS, type BeastKind } from './beasts'
import { ALL, distances, indexOf, same, SIZE, START, steps, type Spot } from './grid'
import { roll, shuffled, type Dice } from './random'

/**
 * A room, grown. Pillars are thrown down and the throw is taken back if it cuts
 * any of the floor off, so there is no room without a way to everybody in it.
 */
export const ROOMS_A_FLOOR = 3
export const LAST_ROOM = 9
export const FLOORS = [
  { name: 'THE FOOD COURT', sub: 'Closed since 1994' },
  { name: 'THE WAVE POOL', sub: 'No lifeguard on duty' },
  { name: 'THE HEAD OFFICE', sub: 'Please take a number' },
] as const
export const floorOf = (room: number) => Math.min(2, Math.floor(room / ROOMS_A_FLOOR))

const BUDGET = [4, 7, 9, 12, 14, 16, 18, 20, 22] as const
const WHO: readonly (readonly BeastKind[])[] = [
  ['cube', 'cube', 'cursor'],
  ['cube', 'cursor', 'dolphin', 'dolphin', 'popup'],
  ['cube', 'cursor', 'dolphin', 'popup', 'bust', 'bust'],
]
/** The first time one turns up is in a room where it can be looked at. */
const FIRST: Partial<Record<number, BeastKind>> = { 1: 'cursor', 2: 'dolphin', 3: 'popup', 5: 'bust' }
const MOST = 8

export interface Grown {
  walls: Spot[]
  beasts: { kind: BeastKind; at: Spot }[]
}

export function growRoom(dice: Dice, room: number): Grown {
  const last = room >= LAST_ROOM
  const walls = growWalls(dice, last ? 4 : 5 + Math.floor(roll(dice) * 5), last)
  const kinds = last ? (['manager'] as BeastKind[]) : guests(dice, room)
  const far = shuffled(
    dice,
    ALL.filter((spot) => steps(spot, START) >= 4 && !walls.some((wall) => same(wall, spot))),
  )
  return { walls, beasts: kinds.map((kind, index) => ({ kind, at: last ? { x: 3, y: 1 } : far[index] })) }
}

function growWalls(dice: Dice, want: number, mirrored: boolean): Spot[] {
  const walls: Spot[] = []
  for (const spot of shuffled(dice, ALL)) {
    if (walls.length >= want) break
    // The mat inside the door, and the tile the Manager stands on, stay clear.
    if (steps(spot, START) < 2 || same(spot, { x: 3, y: 0 }) || (mirrored && (spot.x === 3 || spot.y < 2))) continue
    const next = [...walls, spot]
    if (mirrored) next.push({ x: SIZE - 1 - spot.x, y: spot.y })
    if (whole(next)) walls.splice(0, walls.length, ...next)
  }
  return walls
}

/** Every tile that is not a pillar can be walked to. */
export function whole(walls: readonly Spot[]): boolean {
  const shut = new Set(walls.map(indexOf))
  const far = distances(START, (spot) => shut.has(indexOf(spot)))
  return ALL.every((spot) => shut.has(indexOf(spot)) || far[indexOf(spot)] < Infinity)
}

function guests(dice: Dice, room: number): BeastKind[] {
  const out: BeastKind[] = []
  let left: number = BUDGET[room]
  const first = FIRST[room]
  if (first) {
    out.push(first)
    left -= BEASTS[first].cost
  }
  while (left > 0 && out.length < MOST) {
    const can = WHO[floorOf(room)].filter((kind) => BEASTS[kind].cost <= left && out.filter((one) => one === kind).length < 3)
    if (can.length === 0) break
    const kind = can[Math.floor(roll(dice) * can.length)]
    out.push(kind)
    left -= BEASTS[kind].cost
  }
  return out
}
