/**
 * A room and whoever is standing about in it.
 *
 * Tiles are numbered from the top left, row by row, and a crowd is the list of
 * tiles people stand on. Who holds on to whom is never written down: everybody
 * who is next to somebody is holding on, so the tiles say it already.
 */
export interface Room {
  no: number
  wide: number
  high: number
  /** Pillars. Everybody stops there. */
  walls: readonly number[]
  /** Water. Nobody stops there, and that is the trouble with it. */
  pools: readonly number[]
  /** Where they stand when you come in. The first is the shy one, if there is one. */
  start: readonly number[]
  /** The first of them does not move, and neither does anybody who holds on to them. */
  shy: boolean
  /** Tilts in a shortest way, which ./solve has found. */
  par: number
}

/** Up, right, down, left. */
export const DIRS = [0, 1, 2, 3] as const
export type Dir = (typeof DIRS)[number]

/** The tile next door, or -1 for the end of the floor. */
export function next({ wide, high }: Pick<Room, 'wide' | 'high'>, tile: number, dir: Dir): number {
  const x = tile % wide
  if (dir === 0) return tile >= wide ? tile - wide : -1
  if (dir === 1) return x < wide - 1 ? tile + 1 : -1
  if (dir === 2) return tile < wide * (high - 1) ? tile + wide : -1
  return x > 0 ? tile - 1 : -1
}

/** For everybody, the number of the huddle they are in, counting from 0. */
export function huddles(room: Room, crowd: readonly number[]): number[] {
  const of = new Array<number>(crowd.length).fill(-1)
  let count = 0
  for (let first = 0; first < crowd.length; first++) {
    if (of[first] >= 0) continue
    of[first] = count
    const queue = [first]
    for (let head = 0; head < queue.length; head++) {
      for (const dir of DIRS) {
        const who = crowd.indexOf(next(room, crowd[queue[head]], dir))
        if (who < 0 || of[who] >= 0) continue
        of[who] = count
        queue.push(who)
      }
    }
    count += 1
  }
  return of
}

/** Nobody is alone any more. */
export const together = (room: Room, crowd: readonly number[]) => huddles(room, crowd).every((one) => one === 0)
