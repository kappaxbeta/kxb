import { HOMES, sortOf, STRENGTH } from './buildings'
import { bedsOn, roomFor, shelvesOf, works, yieldAt } from './city'
import { gain, GOODS, purse, type Good, type Goods } from './goods'
import { gridOf } from './grid'
import { armed, HZ, planetsOf, type Building, type Cue, type Empire, type Game, type Planet, type Tax, type Trait } from './state'

/**
 * A second in the life of a city: people go to work, eat, drink, pay tax and
 * decide whether they like it here.
 *
 * Food is grain eaten off the stalk if it must be, or meals if there are mills
 * and restaurants, which feed four times as many from the same field. Beer is
 * for the clubs. A happy city fills up and an unhappy one empties.
 */

export const TRAITS: Record<Trait, { name: string; does: string; good?: Good }> = {
  grove: { name: 'Neon grove', does: 'Half as much wood again', good: 'wood' },
  quarry: { name: 'Marble moon', does: 'Half as much stone again', good: 'stone' },
  forge: { name: 'Forge world', does: 'Half as much metal again', good: 'metal' },
  vault: { name: 'Vault world', does: 'Half as much gold again', good: 'gold' },
  eden: { name: 'Pink eden', does: 'Half as much grain again', good: 'grain' },
  dust: { name: 'Dust ball', does: 'A little of everything' },
}

export const TAXES: readonly { name: string; each: number; mood: number }[] = [
  { name: 'None', each: 0, mood: 14 },
  { name: 'Low', each: 0.014, mood: 5 },
  { name: 'Fair', each: 0.026, mood: -5 },
  { name: 'Cruel', each: 0.045, mood: -26 },
]

const APPETITE = 0.02
const PORRIDGE = 1

/** What one level-one person-second is worth here, for this building: levels, streets, soil. Staffing comes on top. */
export function outputOf(planet: Planet, building: Building): number {
  const street = gridOf(planet).joined.has(building.id) ? 1.25 : 1
  return STRENGTH[building.level] * street * yieldAt(planet, building.kind, building.x, building.y)
}

export const jobsOf = (building: Building): number => (sortOf(building.kind).jobs ?? 0) * building.level

export function jobsOn(planet: Planet): number {
  let jobs = 0
  for (const one of planet.buildings) if (works(one)) jobs += jobsOf(one)
  return jobs
}

/**
 * Who works where. People told to work somewhere go there first, in the order
 * the buildings went up; whoever is left over is shared out evenly among the
 * rest, in whole and part shifts.
 */
export function crewsOn(planet: Planet): Map<number, number> {
  const crews = new Map<number, number>()
  let left = planet.people
  let open = 0
  for (const one of planet.buildings) {
    const jobs = works(one) ? jobsOf(one) : 0
    if (jobs === 0) continue
    if (one.staff < 0) open += jobs
    else {
      const crew = Math.min(left, one.staff, jobs)
      crews.set(one.id, crew)
      left -= crew
    }
  }
  const share = open > 0 ? Math.min(1, left / open) : 0
  for (const one of planet.buildings) if (one.staff < 0 && works(one) && jobsOf(one) > 0) crews.set(one.id, jobsOf(one) * share)
  return crews
}

/** Homes that have grown pay better: a skytower's people earn more than a capsule's. */
function wealth(planet: Planet): number {
  let beds = 0
  let worth = 0
  for (const one of planet.buildings) {
    if (one.kind !== 'home') continue
    beds += HOMES[one.level]
    worth += HOMES[one.level] * (1 + (one.level - 1) * 0.3)
  }
  return beds > 0 ? worth / beds : 1
}

export const taxFrom = (planet: Planet, tax: Tax): number => planet.people * TAXES[tax].each * wealth(planet)

export const blockaded = (planet: Planet): boolean => armed(planet, planet.owner)

/** The reasons a city feels the way it does, each with its share. They add up to what the mood is heading for. */
export function feelings(empire: Empire, planet: Planet, tick: number): { why: string; by: number }[] {
  const { goods } = empire
  const list = [{ why: 'Neon', by: 50 }, { why: `${TAXES[empire.tax].name} tax`, by: TAXES[empire.tax].mood }]
  if (goods.meals > 0) list.push({ why: 'Restaurant meals', by: 14 })
  else if (goods.grain <= 0) list.push({ why: 'Nothing to eat', by: -48 })
  else list.push({ why: 'Raw grain again', by: -2 })
  let seats = 0
  for (const one of planet.buildings) if (one.kind === 'club' && works(one)) seats += [0, 22, 48, 90][one.level]
  if (seats > 0) {
    const share = Math.min(1, seats / Math.max(1, planet.people))
    list.push(goods.beer > 0 ? { why: 'Clubs with beer', by: Math.round(24 * share) } : { why: 'Clubs without beer', by: Math.round(9 * share) })
  }
  if (planet.fought > 0 && tick - planet.fought < 20 * HZ) list.push({ why: 'Fighting in the streets', by: -10 })
  return list
}

/** What a second brings and takes, before any shelf is full. The HUD shows this; the purse gets it. */
export function flowOf(game: Game, empire: Empire): Goods {
  const flow = purse()
  const stock = { ...empire.goods }
  for (const planet of planetsOf(game, empire.id)) turnOver(empire, planet, stock, (good, amount) => void (flow[good] += amount))
  return flow
}

type Tally = (good: Good, amount: number) => void

/** One planet's second. `stock` is drawn down as it goes, so two mills cannot grind the same sack. */
function turnOver(empire: Empire, planet: Planet, stock: Goods, tally: Tally): void {
  const crews = crewsOn(planet)
  const siege = blockaded(planet) ? 0.5 : 1
  const good = TRAITS[planet.trait].good
  for (const building of planet.buildings) {
    if (!works(building)) continue
    const { makes, eats } = sortOf(building.kind)
    if (!makes && !eats) continue
    let share = (outputOf(planet, building) * siege * (crews.get(building.id) ?? 0)) / Math.max(1, jobsOf(building))
    for (const need of GOODS) {
      const want = (eats?.[need] ?? 0) * share
      if (want > 0) share *= Math.min(1, stock[need] / want)
    }
    if (share <= 0) continue
    for (const one of GOODS) {
      const used = (eats?.[one] ?? 0) * share
      if (used > 0) {
        stock[one] -= used
        tally(one, -used)
      }
      const made = (makes?.[one] ?? 0) * share * (one === good ? 1.5 : 1)
      if (made > 0) tally(one, made)
    }
  }
  tally('gold', taxFrom(planet, empire.tax) * siege)

  let hungry = planet.people * APPETITE
  const plates = Math.min(stock.meals, hungry)
  if (plates > 0) {
    stock.meals -= plates
    tally('meals', -plates)
    hungry -= plates
  }
  const raw = Math.min(stock.grain, hungry * PORRIDGE)
  if (raw > 0) {
    stock.grain -= raw
    tally('grain', -raw)
  }
}

export function economy(game: Game, cues: Cue[]): void {
  for (const empire of game.empires) {
    if (!empire.alive) continue
    const flow = flowOf(game, empire)
    const room = shelvesOf(game, empire.id)
    for (const good of GOODS) {
      if (flow[good] >= 0) gain(empire.goods, good, flow[good] * edge(game, empire), roomFor(room, good))
      else empire.goods[good] = Math.max(0, empire.goods[good] + flow[good])
    }
    for (const planet of planetsOf(game, empire.id)) live(game, empire, planet, cues)
  }
}

/** The lords are better or worse at this depending on how hard you asked for it. */
const edge = (game: Game, empire: Empire): number => (empire.person ? 1 : { mild: 0.6, fair: 0.9, grim: 1.3 }[game.level])

function live(game: Game, empire: Empire, planet: Planet, cues: Cue[]): void {
  const goal = Math.max(0, Math.min(100, feelings(empire, planet, game.tick).reduce((sum, one) => sum + one.by, 0)))
  planet.mood += (goal - planet.mood) * 0.05
  const beds = bedsOn(planet)
  const starving = empire.goods.meals <= 0 && empire.goods.grain <= 0
  if (starving && empire.person && planet.people > 3 && game.tick % (20 * HZ) < HZ) cues.push({ type: 'hungry', planet: planet.id, owner: empire.id })
  if (planet.people > beds) planet.people = Math.max(beds, planet.people - 0.5)
  else if (planet.mood < 30) planet.people = Math.max(3, planet.people - 0.25)
  else if (planet.mood > 42 && !starving) planet.people = Math.min(beds, planet.people + 0.12 + (planet.mood - 42) * 0.008)
}
