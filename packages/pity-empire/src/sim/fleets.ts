import { SEATS, SHIPS, TROOPS, type TroopKind } from './forces'
import { MIDDLE, SIDE, SIDES } from './land'
import { newTroop } from './muster'
import { heading, length } from './random'
import { HZ, secs, type Cue, type Empire, type Fleet, type Game, type Planet, type Ship } from './state'

/**
 * Between planets. A fleet leaves an orbit with its holds full, is out of
 * everybody's reach until it arrives, and then is in somebody else's.
 */

/** Seconds from one planet to another. Everybody flies together, so it only depends on how far. */
export const flightOf = (from: Planet, to: Planet): number => 7 + length(to.x - from.x, to.y - from.y) * 0.42

export const seatsIn = (ships: readonly Ship[]): number => ships.reduce((sum, ship) => sum + (ship.kind === 'dropship' ? SEATS - loadOf(ship) : 0), 0)
/** A walker is three people wide. */
export const loadOf = (ship: Ship): number => ship.cargo.reduce((sum, kind) => sum + TROOPS[kind].weight, 0)

export type Manifest = Partial<Record<TroopKind, number>>

export function launch(game: Game, empire: Empire, from: Planet, to: Planet, ids: readonly number[], troops: Manifest, cues: Cue[]): string | null {
  if (from.id === to.id) return 'They are already there.'
  const ships = from.ships.filter((ship) => ship.owner === empire.id && ids.includes(ship.id))
  if (ships.length === 0) return 'Pick some ships first.'
  if (from.owner === empire.id) board(from, empire.id, ships, troops)
  from.ships = from.ships.filter((ship) => !ships.includes(ship))
  for (const ship of ships) {
    ship.order = null
    ship.post = null
    ship.foe = 0
  }
  const total = secs(flightOf(from, to))
  game.fleets.push({ id: game.next, owner: empire.id, from: from.id, to: to.id, ships, left: total, total })
  game.next += 1
  if (to.owner >= 0 && to.owner !== empire.id) cues.push({ type: 'coming', planet: to.id, owner: to.owner, by: empire.id, secs: Math.round(total / HZ) })
  return null
}

/** The healthiest go first, and the heavy ones before those, so the seats come out even. */
function board(planet: Planet, owner: number, ships: Ship[], manifest: Manifest): void {
  for (const kind of ['walker', 'blade', 'trooper', 'sniper'] as const) {
    let left = Math.floor(manifest[kind] ?? 0)
    const ready = planet.troops.filter((one) => one.owner === owner && one.kind === kind).sort((a, b) => b.hp - a.hp || a.id - b.id)
    for (const troop of ready) {
      if (left <= 0) break
      const hold = ships.find((ship) => ship.kind === 'dropship' && loadOf(ship) + TROOPS[kind].weight <= SEATS)
      if (!hold) break
      hold.cargo.push(kind)
      planet.troops = planet.troops.filter((one) => one !== troop)
      left -= 1
    }
  }
}

export function sail(game: Game, cues: Cue[]): void {
  if (game.fleets.length === 0) return
  for (const fleet of game.fleets) {
    fleet.left -= 1
    if (fleet.left <= 0) arrive(game, fleet, cues)
  }
  game.fleets = game.fleets.filter((fleet) => fleet.left > 0)
}

function arrive(game: Game, fleet: Fleet, cues: Cue[]): void {
  const from = game.planets[fleet.from]
  const planet = game.planets[fleet.to]
  const dx = from.x - planet.x
  const dy = from.y - planet.y
  const far = Math.max(1, length(dx, dy))
  // They come in on the side they flew from, in a loose crescent.
  fleet.ships.forEach((ship, index) => {
    const row = Math.floor(index / 7)
    const across = ((index % 7) - 3) * 2.1
    ship.x = (dx / far) * (21 + row * 2) - (dy / far) * across
    ship.y = (dy / far) * (21 + row * 2) + (dx / far) * across
    planet.ships.push(ship)
  })
  if (planet.owner === fleet.owner) {
    unload(game, planet, fleet.ships)
    return
  }
  cues.push({ type: 'orbit', planet: planet.id, owner: planet.owner, by: fleet.owner })
}

/** Coming home: everybody off, by the citadel. */
function unload(game: Game, planet: Planet, ships: readonly Ship[]): void {
  let index = 0
  for (const ship of ships) {
    for (const kind of ship.cargo) {
      const [x, y] = heading(index * 0.0618)
      planet.troops.push(newTroop(game, kind, ship.owner, MIDDLE + x * 3.2, MIDDLE + y * 3.2))
      index += 1
    }
    ship.cargo = []
  }
}

export const landRefusal = (planet: Planet, empire: number): string | null => {
  if (planet.owner === empire) return 'It is already yours.'
  if (!planet.ships.some((ship) => ship.owner === empire && ship.cargo.length > 0)) return 'Nobody is aboard to land.'
  if (planet.ships.some((ship) => ship.owner !== empire)) return 'Clear the sky first. There are enemy ships in orbit.'
  return null
}

export function land(game: Game, empire: Empire, planet: Planet, side: number, cues: Cue[]): string | null {
  const no = landRefusal(planet, empire.id)
  if (no) return no
  const [x, y] = SIDES[side] ?? SIDES[0]
  let count = 0
  for (const ship of planet.ships) {
    if (ship.owner !== empire.id) continue
    for (const kind of ship.cargo) {
      const [dx, dy] = heading(count * 0.0618)
      const out = 0.5 + (count % 5) * 0.45
      planet.troops.push(newTroop(game, kind, empire.id, Math.max(0.5, Math.min(SIDE - 0.6, x + 0.5 + dx * out * (side % 2 ? 0.6 : 2))), Math.max(0.5, Math.min(SIDE - 0.6, y + 0.5 + dy * out * (side % 2 ? 2 : 0.6)))))
      // They came to break in. Whoever wants them to wait says so.
      planet.troops[planet.troops.length - 1].stance = 'attack'
      count += 1
    }
    ship.cargo = []
  }
  planet.fought = game.tick
  cues.push({ type: 'landed', planet: planet.id, owner: planet.owner, by: empire.id, count })
  return null
}

export const mightSpace = (ships: readonly Ship[], owner: number): number => ships.reduce((sum, ship) => (ship.owner === owner ? sum + Math.sqrt(ship.hp * (SHIPS[ship.kind].damage / SHIPS[ship.kind].every)) / 10 : sum), 0)
