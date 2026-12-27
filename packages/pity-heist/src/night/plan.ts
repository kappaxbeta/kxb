import { pick, roll, shuffled, upTo, type Dice } from './random'

/**
 * The building: rooms on a grid, one tile of wall between them.
 *
 * A tile is a metre and its middle is a whole number, so `tiles[at(x, y)]` is
 * what you are standing on when you round where you are. Every room keeps its
 * outer two tiles clear, whatever is on show in the middle. That is what makes
 * every doorway reachable without anybody having to check.
 */
export const ACROSS = 4
export const DOWN = 3
export const PITCH = 9
const INSIDE = PITCH - 1
export const WIDE = ACROSS * PITCH + 1
export const HIGH = DOWN * PITCH + 1

export const FLOOR = 0
export const WALL = 1
/** Something on show, taller than a guard. */
export const STATUE = 2

export type Spot = { x: number; y: number }
/** A doorway two tiles wide. `locked` ones start shut, and guards shut them again. */
export type Door = { id: number; tiles: [Spot, Spot]; upright: boolean; locked: boolean; rooms: [number, number] }
export type Room = { id: number; column: number; row: number; x: number; y: number }
export type Plan = {
  tiles: Uint8Array
  rooms: Room[]
  doors: Door[]
  /** Which door a tile is in, or -1. */
  doorAt: Int16Array
  /** The room you come in by, and the mat in it you leave from. */
  entrance: number
  mat: { x: number; y: number; wide: number; high: number }
}

export const at = (x: number, y: number): number => y * WIDE + x
export const inside = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < WIDE && y < HIGH
export const roomOf = (x: number, y: number): number => {
  const column = Math.min(ACROSS - 1, Math.max(0, Math.floor((x - 0.5) / PITCH)))
  const row = Math.min(DOWN - 1, Math.max(0, Math.floor((y - 0.5) / PITCH)))
  return row * ACROSS + column
}

/** What can be on show, inside the clear ring. Offsets run 2 to 5. */
const SHOWS: readonly (readonly [number, number])[][] = [
  [[2, 2], [5, 2], [2, 5], [5, 5]],
  [[3, 3], [4, 3], [3, 4], [4, 4]],
  [[2, 3], [3, 3], [4, 3], [5, 3]],
  [[3, 2], [3, 3], [3, 4], [3, 5]],
  [[2, 2], [3, 2], [2, 3], [5, 5], [4, 5], [5, 4]],
  [[2, 2], [2, 3], [5, 4], [5, 5]],
  [[2, 4], [3, 2], [5, 3], [4, 5]],
]

export function drawPlan(dice: Dice): Plan {
  const tiles = new Uint8Array(WIDE * HIGH).fill(WALL)
  const doorAt = new Int16Array(WIDE * HIGH).fill(-1)
  const rooms: Room[] = []
  for (let row = 0; row < DOWN; row += 1) {
    for (let column = 0; column < ACROSS; column += 1) {
      const room = { id: rooms.length, column, row, x: column * PITCH + 1, y: row * PITCH + 1 }
      rooms.push(room)
      for (let y = 0; y < INSIDE; y += 1) for (let x = 0; x < INSIDE; x += 1) tiles[at(room.x + x, room.y + y)] = FLOOR
    }
  }

  const entrance = (DOWN - 1) * ACROSS + 1 + upTo(dice, 2)
  const hall = rooms[entrance]
  const mat = { x: hall.x + 2, y: hall.y + INSIDE - 2, wide: 4, high: 2 }
  for (const room of rooms) {
    // The hall stays bare: it is where everybody stands about at the start.
    if (room.id === entrance) continue
    for (const [x, y] of pick(dice, SHOWS)) tiles[at(room.x + x, room.y + y)] = STATUE
  }

  const doors: Door[] = []
  for (const [one, other] of openings(dice, entrance)) {
    const from = rooms[one]
    const upright = rooms[other].column !== from.column
    const slide = 1 + upTo(dice, INSIDE - 3)
    const place = (step: number): Spot => (upright ? { x: from.x + INSIDE, y: from.y + slide + step } : { x: from.x + slide + step, y: from.y + INSIDE })
    const door: Door = {
      id: doors.length,
      tiles: [place(0), place(1)],
      upright,
      // At least one way out of the hall is open, so nobody starts by waiting for Keys.
      locked: one === entrance || other === entrance ? doors.some((was) => was.rooms.includes(entrance) && !was.locked) && roll(dice) < 0.5 : roll(dice) < 0.45,
      rooms: [one, other],
    }
    for (const { x, y } of door.tiles) {
      tiles[at(x, y)] = FLOOR
      doorAt[at(x, y)] = door.id
    }
    doors.push(door)
  }
  return { tiles, rooms, doors, doorAt, entrance, mat }
}

/** Enough doorways that every room can be reached, and a few more so there is a way round. */
function openings(dice: Dice, entrance: number): [number, number][] {
  const every: [number, number][] = []
  for (let id = 0; id < ACROSS * DOWN; id += 1) {
    if (id % ACROSS < ACROSS - 1) every.push([id, id + 1])
    if (id + ACROSS < ACROSS * DOWN) every.push([id, id + ACROSS])
  }
  const reached = new Set([entrance])
  const chosen: [number, number][] = []
  let left = shuffled(dice, every)
  while (reached.size < ACROSS * DOWN) {
    const next = left.find(([one, other]) => reached.has(one) !== reached.has(other))!
    chosen.push(next)
    reached.add(next[0]).add(next[1])
    left = left.filter((edge) => edge !== next)
  }
  for (const edge of left) if (roll(dice) < 0.5) chosen.push(edge)
  return chosen
}
