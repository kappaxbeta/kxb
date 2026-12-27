import type { ItemId } from './catalogue'
import type { HouseId } from './land'

/**
 * A village, whole: one JSON value.
 *
 * Everything somebody would be sorry to lose is in here and nothing else is.
 * The land is grown from `seed`, the neighbours' wanderings are made up again
 * every visit, and what is left is small enough to save every half minute
 * without anybody noticing.
 */
export const VERSION = 1
/** One day in the village, in seconds. Eighteen minutes: long enough to see an evening, short enough to see two. */
export const DAY = 1080
export const POCKETS = 10
export const STACK = 99

export type Critter = 'kappa' | 'turtle' | 'butterfly'
export const CRITTERS: readonly Critter[] = ['kappa', 'turtle', 'butterfly']
export type PlaceId = 'village' | HouseId
export type Pose = 'up' | 'sit' | 'lie' | 'dance'

export interface Me {
  kind: Critter
  /** The colour's file suffix: '' for the one they come in, or 'Mint', 'Gold'… */
  colour: string
  place: PlaceId
  x: number
  z: number
  /** Which way they look, in radians: 0 is south, toward whoever is watching. */
  face: number
  pose: Pose
  /** The thing they are on, when it is not the ground. */
  on: number | null
  /** Where they stood before sitting down, to stand up to. */
  back: { x: number; z: number } | null
}

export interface Plant {
  id: number
  /** `seed:tulip` or `tree:apple`: the item it was. */
  item: ItemId
  x: number
  z: number
  age: number
  fruit: number
  /** Seconds until it carries again. */
  wait: number
}

export interface Thing {
  id: number
  item: ItemId
  place: PlaceId
  /** The tile it was put on; the rest of it lies to its own right and back. */
  x: number
  z: number
  /** Quarter turns: 0 faces south. */
  turn: number
  /** Somebody else's: can be used, cannot be carried off. */
  fixed?: boolean
}

export interface Slot {
  item: ItemId
  count: number
}

export interface Village {
  v: number
  seed: number
  /** Seconds the village has lived. The time of day and every plant's age follow it. */
  clock: number
  me: Me
  shells: number
  pockets: (Slot | null)[]
  /** Which pocket is in hand. */
  hand: number | null
  plants: Plant[]
  things: Thing[]
  /** The next id for a plant or a thing. */
  next: number
  /** The last day each neighbour gave something. */
  gifts: Partial<Record<HouseId | 'stall', number>>
}

export const dayOf = (village: Village): number => Math.floor(village.clock / DAY) + 1
/** 0 at midnight, 0.5 at noon. */
export const timeOf = (village: Village): number => (village.clock % DAY) / DAY

/** Something a command did, for whoever draws and makes noise. The rules never wait for it. */
export type Cue =
  | { type: 'planted'; id: number }
  | { type: 'shook'; id: number; fruit: number }
  | { type: 'picked'; what: 'plant' | 'thing'; x: number; z: number }
  | { type: 'placed'; id: number }
  | { type: 'pose'; pose: Pose }
  | { type: 'door'; into: PlaceId }
  | { type: 'trade'; bought: boolean }
  | { type: 'gift'; item: ItemId }
  | { type: 'no'; why: string }
