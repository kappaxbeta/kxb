import { HALF } from '../sim/land'
import { STRENGTH, TOWER } from '../sim/buildings'
import { works } from '../sim/city'
import { obey } from '../sim/commands'
import { flightOf, landRefusal, mightSpace, seatsIn, type Manifest } from '../sim/fleets'
import { mightOf, TROOPS, TROOP_KINDS, type ForceKind, type ShipKind, type TroopKind } from '../sim/forces'
import { bestOf } from '../sim/muster'
import { tripOf } from '../sim/rocks'
import { roll, whole } from '../sim/random'
import { HZ, planetsOf, type Cue, type Empire, type Game, type LordId, type Planet, type Rock } from '../sim/state'

/**
 * A lord's war. Recruit to a taste, wait for the day, pick somebody they can
 * beat, send everything there is seats for, and land where the walls are not.
 */
type Taste = { troops: [TroopKind, number][]; ships: [ShipKind, number][]; guard: number; rest: number; nerve: number }

const TASTES: Record<LordId, Taste> = {
  chroma: { troops: [['trooper', 4], ['blade', 4], ['walker', 1], ['sniper', 1]], ships: [['dropship', 3], ['fighter', 5], ['frigate', 1], ['cruiser', 1]], guard: 4, rest: 150, nerve: 1 },
  static: { troops: [['trooper', 3], ['sniper', 4], ['walker', 2], ['blade', 1]], ships: [['dropship', 2], ['frigate', 4], ['fighter', 2], ['cruiser', 1]], guard: 9, rest: 260, nerve: 1.5 },
  cassette: { troops: [['trooper', 3], ['blade', 3], ['sniper', 2], ['walker', 3]], ships: [['dropship', 3], ['frigate', 3], ['fighter', 3], ['cruiser', 3]], guard: 6, rest: 230, nerve: 1.3 },
}
const PACE = { mild: 1.5, fair: 1, grim: 0.65 }

export function warPlan(game: Game, empire: Empire, cues: Cue[]): void {
  const taste = TASTES[empire.lord]
  const mine = planetsOf(game, empire.id)
  for (const planet of mine) recruit(game, empire, planet, taste, cues)
  for (const planet of game.planets) if (planet.owner !== empire.id && planet.ships.some((ship) => ship.owner === empire.id)) press(game, empire, planet, mine, cues)
  if (mine.length === 0) return
  const base = baseOf(empire, mine)
  gather(game, empire, mine, base, cues)
  dig(game, empire, mine, cues)
  if (game.tick >= empire.nextWar) {
    const went = attack(game, empire, base, taste, cues)
    empire.nextWar = game.tick + Math.round((went ? taste.rest * PACE[game.level] : 12) * HZ)
  }
}

const troopsOf = (planet: Planet, owner: number) => planet.troops.filter((one) => one.owner === owner)
const groundMight = (planet: Planet, owner: number): number => troopsOf(planet, owner).reduce((sum, one) => sum + mightOf(one.kind, one.hp), 0)

/** What it would take to break in: people, towers, and the citadel's own thick walls. */
export function holdOf(planet: Planet): number {
  let hold = groundMight(planet, planet.owner) + 4
  for (const one of planet.buildings) if (one.kind === 'tower' && works(one)) hold += Math.sqrt((TOWER.damage * STRENGTH[one.level] * 320) / TOWER.every) / 10
  return hold
}

const baseOf = (empire: Empire, mine: readonly Planet[]): Planet =>
  mine.reduce((best, one) => (strength(one, empire.id) > strength(best, empire.id) ? one : best), mine[0])
const strength = (planet: Planet, owner: number): number => mightSpace(planet.ships, owner) + groundMight(planet, owner) + bestOf(planet, 'yard') * 20

function recruit(game: Game, empire: Empire, planet: Planet, taste: Taste, cues: Cue[]): void {
  // The first minutes are for building. After that the army grows with the clock.
  const minutes = game.tick / HZ / 60
  if (planet.drill.length < 2 && bestOf(planet, 'barracks') > 0) {
    const want = Math.min(26, taste.guard + minutes * 1.4)
    if (troopsOf(planet, empire.id).length < want && empire.goods.gold > 60) order(game, empire, planet, fancy(game, taste.troops), cues)
  }
  if (planet.dock.length < 2 && bestOf(planet, 'yard') > 0) {
    const ships = planet.ships.filter((one) => one.owner === empire.id)
    const seats = ships.filter((one) => one.kind === 'dropship').length
    const miners = game.digs.reduce((sum, one) => (one.owner === empire.id ? sum + one.ships.length : sum), 0)
    if (miners < 1 + minutes / 9 && miners < 6) order(game, empire, planet, 'miner', cues)
    if (ships.length < 6 + minutes) order(game, empire, planet, seats < 1 + minutes / 8 ? 'dropship' : fancy(game, taste.ships), cues)
  }
}

const order = (game: Game, empire: Empire, planet: Planet, kind: ForceKind, cues: Cue[]) => obey(game, empire.id, { do: 'train', planet: planet.id, kind, count: 1 }, cues)

function fancy<T extends ForceKind>(game: Game, list: readonly [T, number][]): T {
  let ticket = roll(game) * list.reduce((sum, [, share]) => sum + share, 0)
  for (const [kind, share] of list) if ((ticket -= share) < 0) return kind
  return list[0][0]
}

const warships = (planet: Planet, owner: number) => planet.ships.filter((one) => one.owner === owner && one.kind !== 'miner')

/** Miners with nothing to do go to the nearest rock with something in it. */
function dig(game: Game, empire: Empire, mine: readonly Planet[], cues: Cue[]): void {
  for (const planet of mine) {
    const idle = planet.ships.filter((one) => one.owner === empire.id && one.kind === 'miner')
    if (idle.length === 0) continue
    let near: Rock | null = null
    for (const rock of game.rocks) if (rock.left > 60 && (!near || tripOf(planet, rock) < tripOf(planet, near))) near = rock
    if (near) obey(game, empire.id, { do: 'mine', planet: planet.id, rock: near.id, ships: idle.map((one) => one.id) }, cues)
  }
}

/** Ships on quiet planets come to where the war starts from. */
function gather(game: Game, empire: Empire, mine: readonly Planet[], base: Planet, cues: Cue[]): void {
  if (game.tick % 300 >= 15) return
  for (const planet of mine) {
    if (planet === base) continue
    const ships = warships(planet, empire.id)
    if (ships.length === 0 || planet.ships.some((one) => one.owner !== empire.id)) continue
    const spare = manifest(planet, empire.id, 5, seatsIn(ships))
    obey(game, empire.id, { do: 'launch', from: planet.id, to: base.id, ships: ships.map((one) => one.id), troops: spare }, cues)
  }
}

function manifest(planet: Planet, owner: number, stay: number, seats: number): Manifest {
  const out: Manifest = {}
  let left = seats
  let free = Math.max(0, troopsOf(planet, owner).length - stay)
  for (const kind of ['walker', 'blade', 'trooper', 'sniper'] as const) {
    const here = planet.troops.filter((one) => one.owner === owner && one.kind === kind).length
    const go = Math.min(here, free, Math.floor(left / TROOPS[kind].weight))
    if (go <= 0) continue
    out[kind] = go
    left -= go * TROOPS[kind].weight
    free -= go
  }
  return out
}

function attack(game: Game, empire: Empire, base: Planet, taste: Taste, cues: Cue[]): boolean {
  const ships = warships(base, empire.id)
  const seats = seatsIn(ships)
  if (seats === 0 || base.ships.some((one) => one.owner !== empire.id)) return false
  const troops = manifest(base, empire.id, 2, seats)
  let army = 0
  for (const kind of TROOP_KINDS) army += (troops[kind] ?? 0) * mightOf(kind)
  if (army === 0) return false
  const sky = mightSpace(ships, empire.id)

  let target: Planet | null = null
  let best = 0
  for (const planet of game.planets) {
    if (planet.owner === empire.id) continue
    const owner = game.empires[planet.owner]
    if (owner?.person && owner.sparedUntil > game.tick) continue
    // Nobody starts on somebody who has just moved in.
    if (owner?.person && game.tick < empireGrace(game)) continue
    const guard = holdOf(planet) * taste.nerve
    const above = mightSpace(planet.ships, planet.owner) * taste.nerve + bestOf(planet, 'cannon') * 12
    if (army < guard || sky < above) continue
    const worth = (owner ? 1.5 : 1.2) / (flightOf(base, planet) + 12) / (1 + guard / 40)
    if (worth > best) [target, best] = [planet, worth]
  }
  if (!target) return false
  return !obey(game, empire.id, { do: 'launch', from: base.id, to: target.id, ships: ships.map((one) => one.id), troops }, cues)
}

const empireGrace = (game: Game): number => ({ mild: 12, fair: 8, grim: 5 })[game.level] * 60 * HZ

/** In somebody else's sky: land if it is clear, leave if it is going badly. */
function press(game: Game, empire: Empire, planet: Planet, mine: readonly Planet[], cues: Cue[]): void {
  const ships = planet.ships.filter((one) => one.owner === empire.id)
  if (!landRefusal(planet, empire.id)) {
    obey(game, empire.id, { do: 'land', planet: planet.id, side: softSide(game, planet) }, cues)
    return
  }
  const foes = planet.ships.filter((one) => one.owner !== empire.id)
  const ours = mightSpace(ships, empire.id)
  const theirs = foes.reduce((sum, one) => sum + mightOf(one.kind, one.hp), 0) + bestOf(planet, 'cannon') * 6
  const fighting = planet.troops.some((one) => one.owner === empire.id)
  const lost = foes.length > 0 ? ours < theirs * 0.5 : !fighting
  if (!lost || mine.length === 0) return
  const home = mine.reduce((near, one) => (flightOf(planet, one) < flightOf(planet, near) ? one : near), mine[0])
  obey(game, empire.id, { do: 'launch', from: planet.id, to: home.id, ships: ships.map((one) => one.id), troops: {} }, cues)
}

/** The side with the fewest towers looking at it. */
function softSide(game: Game, planet: Planet): number {
  const watch = [0, 0, 0, 0]
  for (const one of planet.buildings) {
    if (one.kind !== 'tower') continue
    const dx = one.x - HALF
    const dy = one.y - HALF
    watch[Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 0 : 2) : dx > 0 ? 1 : 3] += one.level
  }
  const least = Math.min(...watch)
  const soft = [0, 1, 2, 3].filter((side) => watch[side] === least)
  return soft[whole(game, 0, soft.length - 1)]
}

