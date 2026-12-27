import { STRENGTH, type BuildingKind } from './buildings'
import { keepLevel, shortOf, works } from './city'
import { forceOf, isShip, SHIPS, TROOPS, type ForceKind, type ShipKind, type TroopKind } from './forces'
import { lacking, pay } from './goods'
import { centre } from './grid'
import { heading, roll } from './random'
import { DT, planetsOf, type Cue, type Empire, type Game, type Planet, type Ship, type Troop } from './state'

/** Turning people into an army: barracks drill, shipyards rivet, and an empire can only lead so many. */

const QUEUE = 12

export const bestOf = (planet: Planet, kind: BuildingKind): number =>
  planet.buildings.reduce((sum, one) => (one.kind === kind && works(one) ? sum + STRENGTH[one.level] : sum), 0)

/** Everybody under arms, on every planet, in every fleet, in every hold, and still on the parade ground. */
export function musterOf(game: Game, empire: number): number {
  let sum = 0
  const count = (ship: Ship) => {
    sum += SHIPS[ship.kind].weight
    for (const kind of ship.cargo) sum += TROOPS[kind].weight
  }
  for (const planet of game.planets) {
    for (const troop of planet.troops) if (troop.owner === empire) sum += TROOPS[troop.kind].weight
    for (const ship of planet.ships) if (ship.owner === empire) count(ship)
    if (planet.owner !== empire) continue
    for (const kind of planet.drill) sum += TROOPS[kind].weight
    for (const kind of planet.dock) sum += SHIPS[kind].weight
  }
  for (const fleet of game.fleets) if (fleet.owner === empire) fleet.ships.forEach(count)
  for (const dig of game.digs) if (dig.owner === empire) dig.ships.forEach(count)
  return sum
}

export function musterLimit(game: Game, empire: number): number {
  let limit = 16
  for (const planet of planetsOf(game, empire)) {
    limit += keepLevel(planet) * 10
    for (const one of planet.buildings) if ((one.kind === 'barracks' || one.kind === 'yard') && works(one)) limit += one.level * 6
  }
  return Math.min(180, limit)
}

/** Why this cannot be trained here at all, whatever it costs. */
export function trainRefusal(planet: Planet, kind: ForceKind): string | null {
  const ship = isShip(kind)
  if (bestOf(planet, ship ? 'yard' : 'barracks') === 0) return ship ? 'Needs a shipyard here.' : 'Needs a barracks here.'
  const need = forceOf(kind).keep ?? 1
  return keepLevel(planet) < need ? `Needs a level ${need} citadel.` : null
}

export function train(game: Game, empire: Empire, planet: Planet, kind: ForceKind): string | null {
  const no = trainRefusal(planet, kind)
  if (no) return no
  const { price, weight } = forceOf(kind)
  if ((isShip(kind) ? planet.dock : planet.drill).length >= QUEUE) return 'The queue is full.'
  if (musterOf(game, empire.id) + weight > musterLimit(game, empire.id)) return 'You cannot lead more. Bigger citadels and more barracks help.'
  if (planet.people < weight + 3) return 'Not enough people left here to recruit.'
  const short = lacking(empire.goods, price)
  if (short) return shortOf(short)
  pay(empire.goods, price)
  planet.people -= weight
  if (isShip(kind)) planet.dock.push(kind)
  else planet.drill.push(kind)
  return null
}

/** Takes the last one of its kind out of the queue, for everything it cost. */
export function cancel(empire: Empire, planet: Planet, kind: ForceKind): string | null {
  const queue: ForceKind[] = isShip(kind) ? planet.dock : planet.drill
  const last = queue.lastIndexOf(kind)
  if (last < 0) return 'There is none in the queue.'
  if (last === 0) {
    if (isShip(kind)) planet.docked = 0
    else planet.drilled = 0
  }
  queue.splice(last, 1)
  const { price, weight } = forceOf(kind)
  for (const good of ['gold', 'wood', 'stone', 'metal'] as const) empire.goods[good] += price[good] ?? 0
  planet.people += weight
  return null
}

export function drill(game: Game, planet: Planet, cues: Cue[]): void {
  if (planet.drill.length > 0) {
    planet.drilled += DT * bestOf(planet, 'barracks')
    const kind = planet.drill[0]
    if (planet.drilled >= TROOPS[kind].secs) {
      planet.drill.shift()
      planet.drilled = 0
      const door = planet.buildings.find((one) => one.kind === 'barracks') ?? planet.buildings[0]
      const [x, y] = centre(door)
      planet.troops.push(newTroop(game, kind, planet.owner, x + (roll(game) - 0.5) * 2, y + 1.6))
      cues.push({ type: 'ready', planet: planet.id, owner: planet.owner, kind })
    }
  }
  if (planet.dock.length > 0) {
    planet.docked += DT * bestOf(planet, 'yard')
    const kind = planet.dock[0]
    if (planet.docked >= SHIPS[kind].secs) {
      planet.dock.shift()
      planet.docked = 0
      const [x, y] = heading(roll(game))
      planet.ships.push(newShip(game, kind, planet.owner, x * 5, y * 5))
      cues.push({ type: 'ready', planet: planet.id, owner: planet.owner, kind })
    }
  }
}

export function newTroop(game: Game, kind: TroopKind, owner: number, x: number, y: number): Troop {
  const id = game.next
  game.next += 1
  return { id, kind, owner, x, y, hp: TROOPS[kind].hp, cool: 0, order: null, foe: 0, stance: 'guard', post: [x, y] }
}

export function newShip(game: Game, kind: ShipKind, owner: number, x: number, y: number): Ship {
  const id = game.next
  game.next += 1
  return { id, kind, owner, x, y, hp: SHIPS[kind].hp, cool: 0, order: null, foe: 0, stance: 'attack', post: null, cargo: [] }
}
