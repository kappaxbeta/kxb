import { huddles, next, type Dir, type Room } from './room'

/**
 * The only thing that ever happens: the floor is tilted, and everybody slides
 * that way at once, a tile at a time, until nobody can. A huddle slides as one,
 * so one of them behind a pillar holds up all of them. Holding on happens
 * afterwards, when they have come to rest: two who pass each other do not meet.
 */
export interface Tilted {
  crowd: number[]
  /** How many tiles each of them went. */
  far: number[]
  /** Whoever ended up in the water, by place in the crowd. Everything stops there. */
  wet: number[]
}

/** Null if nobody would move, which makes it no tilt at all. */
export function tilt(room: Room, before: readonly number[], dir: Dir): Tilted | null {
  const of = huddles(room, before)
  const crowd = [...before]
  const far = crowd.map(() => 0)
  const held: boolean[] = []
  if (room.shy) held[of[0]] = true
  for (let step = 0; ; step++) {
    const stuck = [...held]
    // Whoever is behind somebody who is stuck is stuck, and so on back through the room.
    for (let again = true; again; ) {
      again = false
      for (let who = 0; who < crowd.length; who++) {
        if (stuck[of[who]]) continue
        const to = next(room, crowd[who], dir)
        const other = crowd.indexOf(to)
        if (to >= 0 && !room.walls.includes(to) && (other < 0 || !stuck[of[other]])) continue
        stuck[of[who]] = true
        again = true
      }
    }
    if (of.every((one) => stuck[one])) return step === 0 ? null : { crowd, far, wet: [] }
    for (let who = 0; who < crowd.length; who++) {
      if (stuck[of[who]]) continue
      crowd[who] = next(room, crowd[who], dir)
      far[who] += 1
    }
    const wet = crowd.flatMap((tile, who) => (room.pools.includes(tile) ? [who] : []))
    if (wet.length > 0) return { crowd, far, wet }
  }
}
