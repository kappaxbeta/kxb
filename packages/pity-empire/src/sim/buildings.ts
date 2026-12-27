import { times, type Good, type Price } from './goods'

/**
 * Everything that can stand on a planet.
 *
 * `size` is its footprint in cells. `jobs` is how many people it takes to run,
 * `makes` what a level-one building turns out in a second with all of them at
 * work, and `eats` what that uses up. Three levels each, and nothing may be
 * taller than the citadel.
 */
export const BUILDINGS = {
  keep: { name: 'Citadel', does: 'The heart of the planet. Lose it and you lose the planet. Its level is the limit for everything else.', size: 3, hp: 1300, price: { wood: 220, stone: 220, metal: 60, gold: 80 }, secs: 14 },
  home: { name: 'Homes', does: 'People live here, work, and pay tax. Grows from capsules to a condo to a skytower.', size: 2, hp: 260, price: { wood: 30, stone: 10 }, secs: 4 },
  street: { name: 'Street', does: 'Whatever a street joins to the citadel works a quarter faster. Homes need one to grow.', size: 1, hp: 60, price: { stone: 1 }, secs: 0 },
  lumber: { name: 'Lumber rig', does: 'Cuts wood. Build it where the neon trees are thick.', size: 2, hp: 240, price: { wood: 25 }, secs: 4, jobs: 3, makes: { wood: 0.9 } },
  quarry: { name: 'Quarry', does: 'Digs stone. Must stand on a stone field.', size: 2, hp: 300, price: { wood: 40 }, secs: 5, jobs: 3, makes: { stone: 0.65 } },
  mine: { name: 'Metal mine', does: 'Digs metal. Must stand on a metal seam.', size: 2, hp: 300, price: { wood: 50, stone: 20 }, secs: 5, jobs: 4, makes: { metal: 0.5 } },
  goldmine: { name: 'Gold mine', does: 'Digs gold. Must stand on a gold vein.', size: 2, hp: 300, price: { wood: 50, stone: 40 }, secs: 6, jobs: 4, makes: { gold: 0.45 } },
  depot: { name: 'Warehouse', does: 'A hall for goods: room for more wood, stone and metal.', size: 2, hp: 360, price: { wood: 50, stone: 20 }, secs: 5 },
  granary: { name: 'Food hall', does: 'Room for more grain, flour, meals and beer.', size: 2, hp: 360, price: { wood: 50, stone: 20 }, secs: 5 },
  farm: { name: 'Farm', does: 'Grows grain under pink light. People will eat it as it is, if they must.', size: 2, hp: 200, price: { wood: 40 }, secs: 4, jobs: 3, makes: { grain: 0.8 } },
  mill: { name: 'Mill', does: 'Turns grain into flour.', size: 2, hp: 220, price: { wood: 50, stone: 20 }, secs: 5, jobs: 2, eats: { grain: 0.7 }, makes: { flour: 0.7 } },
  diner: { name: 'Restaurant', does: 'Cooks flour into meals, four to a sack, and people like eating out.', size: 2, hp: 220, price: { wood: 50, stone: 20, gold: 20 }, secs: 5, jobs: 3, eats: { flour: 0.4 }, makes: { meals: 1.6 } },
  brewery: { name: 'Brewery', does: 'Turns grain into beer for the clubs.', size: 2, hp: 220, price: { wood: 60, stone: 20 }, secs: 5, jobs: 2, eats: { grain: 0.4 }, makes: { beer: 0.4 } },
  club: { name: 'Club', does: 'People come home happy. Happier still if there is beer.', size: 2, hp: 220, price: { wood: 50, stone: 20, gold: 50 }, secs: 5, jobs: 2, eats: { beer: 0.12 } },
  barracks: { name: 'Barracks', does: 'Trains your army.', size: 2, hp: 420, price: { wood: 80, stone: 50 }, secs: 6 },
  yard: { name: 'Shipyard', does: 'Builds spaceships, for war and for mining. Needs a level 2 citadel.', size: 3, hp: 500, price: { wood: 120, stone: 100, metal: 60 }, secs: 9, keep: 2 },
  wall: { name: 'Wall', does: 'Invaders must cut through it. So must you, unless there is a gate.', size: 1, hp: 420, price: { stone: 4 }, secs: 0 },
  gate: { name: 'Gate', does: 'A wall your own people can walk through.', size: 1, hp: 520, price: { stone: 15, metal: 5 }, secs: 2 },
  tower: { name: 'Laser tower', does: 'Burns invaders on the ground.', size: 1, hp: 420, price: { wood: 20, stone: 50, metal: 15 }, secs: 5 },
  cannon: { name: 'Orbital cannon', does: 'Fires at enemy ships in orbit. Needs a level 2 citadel.', size: 2, hp: 480, price: { stone: 100, metal: 90, gold: 50 }, secs: 8, keep: 2 },
} as const satisfies Record<string, BuildingSort>

type BuildingSort = {
  name: string
  does: string
  size: 1 | 2 | 3
  hp: number
  price: Price
  /** Seconds it takes to go up. */
  secs: number
  jobs?: number
  makes?: Partial<Record<Good, number>>
  eats?: Partial<Record<Good, number>>
  /** The citadel level it needs. */
  keep?: number
}

export type BuildingKind = keyof typeof BUILDINGS
export const BUILDING_KINDS = Object.keys(BUILDINGS) as BuildingKind[]
export const sortOf = (kind: BuildingKind): BuildingSort => BUILDINGS[kind]

export const TOP_LEVEL = 3
/** Streets and gates are what they are. */
export const grows = (kind: BuildingKind): boolean => kind !== 'street' && kind !== 'gate'
/** How much more a building does at each level. */
export const STRENGTH = [0, 1, 1.9, 3.1] as const
const UPGRADE = [0, 1, 2, 4.2] as const

export const priceOf = (kind: BuildingKind, level = 1): Price => times(sortOf(kind).price, kind === 'keep' ? [0, 1, 1, 2.6][level] : UPGRADE[level])
export const hpOf = (kind: BuildingKind, level: number): number => Math.round(sortOf(kind).hp * [0, 1, 1.7, 2.7][level])

export const HOMES = [0, 8, 19, 36] as const
export const HOME_NAMES = ['', 'Capsules', 'Condo', 'Skytower'] as const
export const nameOf = (kind: BuildingKind, level = 1): string => (kind === 'home' ? HOME_NAMES[level] : sortOf(kind).name)
/** People a citadel of this level needs under it before it will grow. */
export const KEEP_PEOPLE = [0, 0, 22, 55] as const
/** What the citadel itself has beds and shelves for. */
export const KEEP_BEDS = 14
export const SHELVES = 500
/** What one level of a warehouse or a food hall adds. */
export const DEPOT_SHELVES = 450

/** The deposit an extractor has to stand on, as a cell of ./land. */
export const DEPOSIT: Partial<Record<BuildingKind, number>> = { quarry: 2, mine: 3, goldmine: 4 }

/** A tower's gun and a cannon's. */
export const TOWER = { range: 6.5, damage: 13, every: 0.9 }
export const CANNON = { damage: 46, every: 2.6 }
