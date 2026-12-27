import { BUILDINGS, DEPOSIT, DEPOT_SHELVES, grows, HOMES, hpOf, KEEP_BEDS, KEEP_PEOPLE, priceOf, SHELVES, sortOf, TOP_LEVEL, type BuildingKind } from './buildings'
import { isFood, lacking, pay, type Good } from './goods'
import { eachCell, gridOf } from './grid'
import { cell, inside, landOf, SIDE, TREE, VOID } from './land'
import { cityOf, planetsOf, type Building, type Empire, type Game, type Planet } from './state'

/** Putting things up, making them taller and taking them down. Every refusal is a sentence a person can act on. */

export const keepLevel = (planet: Planet): number => cityOf(planet)?.level ?? 0

/** Cells kept free all round the edge, so that nobody can wall up the landing grounds. */
const SHORE = 3

/** What a new extractor would dig here, as a share of what it could: 0 to about 1.3. */
export function yieldAt(planet: Planet, kind: BuildingKind, x: number, y: number): number {
  const land = landOf(planet)
  if (kind === 'lumber') {
    const { at } = gridOf(planet)
    let trees = 0
    for (let j = y - 3; j < y + 5; j += 1) for (let i = x - 3; i < x + 5; i += 1) if (inside(i, j) && land[cell(i, j)] === TREE && !at[cell(i, j)]) trees += 1
    return Math.min(1.3, trees / 18)
  }
  const field = DEPOSIT[kind]
  if (field === undefined) return 1
  let found = 0
  let under = 0
  for (let j = y - 1; j < y + 3; j += 1) {
    for (let i = x - 1; i < x + 3; i += 1) {
      if (!inside(i, j) || land[cell(i, j)] !== field) continue
      found += 1
      if (i >= x && i < x + 2 && j >= y && j < y + 2) under += 1
    }
  }
  return under < 2 ? 0 : Math.min(1.3, found / 7)
}

/** Why this cannot stand here, or null when it can. The price is asked separately. */
export function refusal(planet: Planet, kind: BuildingKind, x: number, y: number): string | null {
  const sort = sortOf(kind)
  if (kind === 'keep') return 'One citadel is enough.'
  if (sort.keep && keepLevel(planet) < sort.keep) return `${sort.name} needs a level ${sort.keep} citadel.`
  const land = landOf(planet)
  const { at } = gridOf(planet)
  for (let j = y; j < y + sort.size; j += 1) {
    for (let i = x; i < x + sort.size; i += 1) {
      if (!inside(i, j)) return 'That is off the edge of the world.'
      const index = cell(i, j)
      if (at[index]) return 'Something is already standing there.'
      if (land[index] === VOID) return 'There is no ground there.'
      if (i < SHORE || j < SHORE || i >= SIDE - SHORE || j >= SIDE - SHORE) return 'Too close to the edge. That is where ships land.'
      // A street may cross a field; a house on a gold vein would be a mistake.
      if (land[index] > TREE && DEPOSIT[kind] === undefined && sort.size > 1) return 'Keep the fields free for digging.'
    }
  }
  if (DEPOSIT[kind] !== undefined && yieldAt(planet, kind, x, y) === 0) return `${sort.name} has to stand on its own field.`
  if (kind === 'lumber' && yieldAt(planet, kind, x, y) < 0.15) return 'There are not enough trees here.'
  return null
}

const SHORT: Record<Good, string> = { gold: 'gold', wood: 'wood', stone: 'stone', metal: 'metal', grain: 'grain', flour: 'flour', meals: 'meals', beer: 'beer' }
export const shortOf = (good: Good): string => `Not enough ${SHORT[good]}.`

export function build(game: Game, empire: Empire, planet: Planet, kind: BuildingKind, x: number, y: number): string | null {
  const no = refusal(planet, kind, x, y)
  if (no) return no
  const price = priceOf(kind)
  const short = lacking(empire.goods, price)
  if (short) return shortOf(short)
  pay(empire.goods, price)
  put(game, planet, kind, x, y)
  return null
}

export function put(game: Game, planet: Planet, kind: BuildingKind, x: number, y: number, level = 1, done = false): Building {
  const work = done ? 0 : BUILDINGS[kind].secs
  const building: Building = { id: game.next, kind, x, y, level, hp: hpOf(kind, level), work, cool: 0, staff: -1 }
  game.next += 1
  planet.buildings.push(building)
  planet.built += 1
  return building
}

/** Why this cannot grow, or null when only the price stands in the way. */
export function upgradeRefusal(planet: Planet, building: Building): string | null {
  if (!grows(building.kind)) return 'This is as good as it gets.'
  if (building.level >= TOP_LEVEL) return 'As tall as it goes.'
  if (building.work > 0) return 'Still being built.'
  if (building.kind === 'keep') {
    const need = KEEP_PEOPLE[building.level + 1]
    return planet.people < need ? `Needs ${need} people on this planet.` : null
  }
  if (building.level >= keepLevel(planet)) return `Needs a level ${building.level + 1} citadel.`
  if (building.kind === 'home' && !gridOf(planet).joined.has(building.id)) return 'Needs a street to the citadel.'
  return null
}

export function upgrade(empire: Empire, planet: Planet, building: Building): string | null {
  const no = upgradeRefusal(planet, building)
  if (no) return no
  const price = priceOf(building.kind, building.level + 1)
  const short = lacking(empire.goods, price)
  if (short) return shortOf(short)
  pay(empire.goods, price)
  building.level += 1
  building.hp = hpOf(building.kind, building.level)
  building.work = BUILDINGS[building.kind].secs * building.level * 0.8
  return null
}

export function raze(empire: Empire, planet: Planet, building: Building): string | null {
  if (building.kind === 'keep') return 'Not the citadel.'
  // Half of what the first level cost comes back: enough to forgive a mistake, not enough to make a trade of it.
  const back = priceOf(building.kind)
  for (const good of ['gold', 'wood', 'stone', 'metal'] as const) empire.goods[good] += Math.floor((back[good] ?? 0) / 2)
  remove(planet, building)
  return null
}

/**
 * What a stroke over these cells would tear down. A single cell means the thing
 * standing there. A longer stroke only takes streets, walls and gates, so that
 * following a street round a corner never costs anybody a restaurant.
 */
export function doomedBy(planet: Planet, cells: readonly (readonly [number, number])[]): Building[] {
  const { at } = gridOf(planet)
  const found = new Set<Building>()
  for (const [x, y] of cells) {
    const one = inside(x, y) ? planet.buildings[at[cell(x, y)] - 1] : undefined
    if (one && (cells.length === 1 || !grows(one.kind))) found.add(one)
  }
  return [...found]
}

export function remove(planet: Planet, building: Building): void {
  planet.buildings = planet.buildings.filter((one) => one !== building)
  planet.built += 1
}

export const works = (building: Building): boolean => building.work <= 0

export function bedsOn(planet: Planet): number {
  let beds = 0
  for (const one of planet.buildings) {
    if (one.kind === 'keep') beds += KEEP_BEDS * one.level
    // A home being made taller still has its old rooms.
    else if (one.kind === 'home') beds += HOMES[works(one) ? one.level : one.level - 1]
  }
  return beds
}

export type Shelves = { stuff: number; food: number }

/** How much of any one good the empire has room for: things to build with in warehouses, things to eat in food halls. */
export function shelvesOf(game: Game, empire: number): Shelves {
  const shelves = { stuff: SHELVES / 2, food: SHELVES / 2 }
  for (const planet of planetsOf(game, empire)) {
    shelves.stuff += SHELVES / 2
    shelves.food += SHELVES / 2
    for (const one of planet.buildings) {
      if (one.kind === 'depot' && works(one)) shelves.stuff += DEPOT_SHELVES * one.level
      if (one.kind === 'granary' && works(one)) shelves.food += DEPOT_SHELVES * one.level
    }
  }
  return shelves
}
export const roomFor = (shelves: Shelves, good: Good): number => (good === 'gold' ? Infinity : isFood(good) ? shelves.food : shelves.stuff)

/** The cells of a building, as a list. */
export function cellsOf(building: { kind: BuildingKind; x: number; y: number }): number[] {
  const out: number[] = []
  eachCell(building, (x, y) => void out.push(cell(x, y)))
  return out
}
