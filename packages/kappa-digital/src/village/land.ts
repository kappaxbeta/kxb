import type { Who, Kind, Place } from './state'

/**
 * The island. One metre is one tile, the middle of the square is 0,0, x runs
 * east and z runs south, towards whoever is looking.
 *
 * It is the same shape for everybody except its coast, which comes out of the
 * village's number. What a player adds lies on top and is kept elsewhere.
 */
export type Ground = 'sea' | 'sand' | 'grass' | 'path' | 'pool'
export const EDGE = 27

export interface House {
  /** `home` is the player's; the others belong to neighbours, in the order of ./people. */
  slot: 'home' | 0 | 1 | 2
  x: number
  z: number
}
export const HOUSE = { w: 6, d: 5, h: 3.2, door: 1.5 } as const
export const HOUSES: readonly House[] = [
  { slot: 'home', x: -10, z: -8 },
  { slot: 0, x: 10, z: -8 },
  { slot: 1, x: -11, z: 6 },
  { slot: 2, x: 11, z: 6 },
]
export const VENDOR = { x: 4, z: -2, w: 2, d: 1, h: 2.4 } as const
export const POOL = { x: 0, z: -12, rx: 5.5, rz: 3 } as const

/** Whoever the player is not, and the cowgirl. */
export const neighbours = (me: Kind): Who[] => [...(['dragon', 'turtle', 'butterfly'] as const).filter((one) => one !== me), 'cowgirl']
export function placeOf(house: House, me: Kind): Place {
  return house.slot === 'home' ? 'home' : `at:${neighbours(me)[house.slot]}`
}
export const houseOf = (place: Place, me: Kind): House | undefined => HOUSES.find((house) => placeOf(house, me) === place)
/** The spot in front of a door, just outside. */
export const doorstep = (house: House) => ({ x: house.x, z: house.z + HOUSE.d / 2 + 1 })

export function coast(seed: number, angle: number): number {
  const a = (seed % 628) / 100
  return 21 + Math.sin(angle * 3 + a) * 1.5 + Math.sin(angle * 5 - a * 2) * 0.9
}

export function groundAt(seed: number, x: number, z: number): Ground {
  // A pier, for looking at the sea from.
  if (Math.abs(x) <= 1.5 && z > 12 && z <= 25.5) return 'path'
  const far = Math.hypot(x, z)
  const shore = coast(seed, Math.atan2(z, x))
  if (far > shore) return 'sea'
  if (((x - POOL.x) / POOL.rx) ** 2 + ((z - POOL.z) / POOL.rz) ** 2 < 1) return 'pool'
  if (far > shore - 2) return 'sand'
  if (Math.abs(x) <= 4.5 && Math.abs(z) <= 4.5) return 'path'
  // The two streets, the avenue between them, and a step up to every door.
  if (Math.abs(z + 3.5) <= 1 && Math.abs(x) <= 11) return 'path'
  if (Math.abs(z - 10.5) <= 1 && Math.abs(x) <= 12) return 'path'
  if (Math.abs(x) <= 1.5 && z >= 0 && z <= 12) return 'path'
  return 'grass'
}

/** Inside a house: half its width and depth, and where the mat is. */
export const ROOM = { w: 5.5, d: 4.5, mat: 4 } as const
