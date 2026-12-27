import type { BuildingKind } from './buildings'
import type { ShipKind, TroopKind } from './forces'
import type { Goods } from './goods'

/**
 * The whole war, as one JSON value.
 *
 * No classes, no Maps, no functions and nothing worked out from something else:
 * whatever is in here is what a save is, and what one player sends another.
 * Everything derived (which cell is built on, which way to walk) is worked out
 * again beside it, in ./grid and ./paths.
 */

/** Ten steps a second, always. Playing faster is more steps, never longer ones. */
export const HZ = 10
export const DT = 1 / HZ

export type Trait = 'grove' | 'quarry' | 'forge' | 'vault' | 'eden' | 'dust'
export type LordId = 'chroma' | 'static' | 'cassette'
export type Level = 'mild' | 'fair' | 'grim'
export type Tax = 0 | 1 | 2 | 3
/** Alone; two people in one empire; or two people in two. */
export type Mode = 'solo' | 'together' | 'against'

export type Building = {
  id: number
  kind: BuildingKind
  x: number
  y: number
  level: number
  hp: number
  /** Seconds of building work left. Nothing works while it is above zero. */
  work: number
  cool: number
  /** How many people were told to work here, or -1 for as many as can be spared. */
  staff: number
}

/**
 * How somebody fights when nobody is telling them where to walk. `attack` goes
 * and finds the enemy, `guard` keeps near its post and comes back to it, and
 * `hold` does not move an inch.
 */
export const STANCES = ['attack', 'guard', 'hold'] as const
export type Stance = (typeof STANCES)[number]

/** Where to go, or what to go for. `pace` keeps a formation at the speed of its slowest. */
export type Order = { x: number; y: number; at?: number; pace?: number }
export type Troop = { id: number; kind: TroopKind; owner: number; x: number; y: number; hp: number; cool: number; order: Order | null; foe: number; stance: Stance; post: [number, number] }
export type Ship = { id: number; kind: ShipKind; owner: number; x: number; y: number; hp: number; cool: number; order: Order | null; foe: number; stance: Stance; /** Its place in a formation, or null to park wherever there is room. */ post: [number, number] | null; cargo: TroopKind[] }

export type Planet = {
  id: number
  name: string
  trait: Trait
  seed: number
  /** On the galaxy map. */
  x: number
  y: number
  /** Whose it is; -1 is nobody's, which does not mean nobody is there. */
  owner: number
  buildings: Building[]
  /** Counts every change to what stands where, so that what is derived from it knows it is old. */
  built: number
  people: number
  mood: number
  troops: Troop[]
  ships: Ship[]
  drill: TroopKind[]
  drilled: number
  dock: ShipKind[]
  docked: number
  /** The step somebody last bled here. */
  fought: number
}

export type Fleet = { id: number; owner: number; from: number; to: number; ships: Ship[]; left: number; total: number }

/** An asteroid on the galaxy map, and what is left in it. */
export type Rock = { id: number; x: number; y: number; good: 'metal' | 'stone' | 'gold'; left: number; full: number }
/** Miners on the way to a rock, at it, or on the way back. They do it again until `last`. */
export type Dig = { id: number; owner: number; planet: number; rock: number; ships: Ship[]; phase: 'out' | 'dig' | 'back'; left: number; total: number; load: number; good?: Rock['good']; last: boolean }

export type Empire = {
  id: number
  name: string
  /** The mind it has whenever no person is in the chair. */
  lord: LordId
  /** Whether a person has the chair. */
  person: boolean
  /** A person has the chair and is not in it, so the computer plays it until they are back. */
  away: boolean
  goods: Goods
  tax: Tax
  alive: boolean
  /** How sorry everybody is for them, 0 to 3. */
  pity: number
  /** The lords leave them alone until this step. */
  sparedUntil: number
  nextWar: number
}

export type Game = {
  v: 1
  seed: number
  rng: number
  tick: number
  next: number
  level: Level
  mode: Mode
  empires: Empire[]
  planets: Planet[]
  fleets: Fleet[]
  rocks: Rock[]
  digs: Dig[]
  /** The empire that won, or null while it is still going on. */
  winner: number | null
}

/**
 * Something that happened, for whoever is drawing or listening. Never kept: a
 * cue nobody heard changed nothing.
 */
export type Cue =
  | { type: 'shot'; planet: number; space: boolean; by: 'troop' | 'tower' | 'ship' | 'cannon'; kind: string; owner: number; x: number; y: number; tx: number; ty: number }
  | { type: 'boom'; planet: number; space: boolean; x: number; y: number; big: number }
  | { type: 'built'; planet: number; owner: number; kind: BuildingKind; level: number }
  | { type: 'ready'; planet: number; owner: number; kind: TroopKind | ShipKind }
  | { type: 'coming'; planet: number; owner: number; by: number; secs: number }
  | { type: 'orbit'; planet: number; owner: number; by: number }
  | { type: 'landed'; planet: number; owner: number; by: number; count: number }
  | { type: 'taken'; planet: number; from: number; by: number }
  | { type: 'repelled'; planet: number; owner: number; by: number }
  | { type: 'fallen'; empire: number; by: number }
  | { type: 'pity'; empire: number; by: number }
  | { type: 'hauled'; owner: number; good: Rock['good']; amount: number }
  | { type: 'spent'; owner: number }
  | { type: 'hungry'; planet: number; owner: number }
  | { type: 'won'; empire: number }

export const armed = (planet: Planet, owner: number): boolean => planet.ships.some((ship) => ship.owner !== owner)
export const cityOf = (planet: Planet): Building | undefined => planet.buildings.find((one) => one.kind === 'keep')
export const planetsOf = (game: Game, empire: number): Planet[] => game.planets.filter((planet) => planet.owner === empire)
export const secs = (seconds: number): number => Math.round(seconds * HZ)
