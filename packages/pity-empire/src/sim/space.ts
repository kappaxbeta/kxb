import { CANNON, STRENGTH } from './buildings'
import { works } from './city'
import { matchup, SHIPS } from './forces'
import { heading, length } from './random'
import { DT, HZ, type Cue, type Planet, type Ship, type Game } from './state'

/**
 * Above a planet: a round arena with the planet in the middle of it.
 *
 * Ships with an enemy about pick the one they are best against, keep their own
 * distance from it and fire. The planet's cannons join in from below. With
 * nobody to fight they park on a ring, their owner's on the inside.
 */
export const ARENA = 26

export function space(game: Game, planet: Planet, cues: Cue[]): void {
  const { ships } = planet
  if (ships.length === 0) return
  const first = ships[0].owner
  const mixed = ships.some((one) => one.owner !== first)
  for (const ship of ships) {
    ship.cool = Math.max(0, ship.cool - DT)
    if (mixed) fight(game, planet, ship, cues)
    else park(planet, ship)
    if (!mixed && ship.owner === planet.owner && ship.hp < SHIPS[ship.kind].hp && game.tick % HZ === 0) {
      ship.hp = Math.min(SHIPS[ship.kind].hp, ship.hp + SHIPS[ship.kind].hp * 0.02)
    }
  }
  cannons(planet, cues)
  if (ships.length > 1) spread(ships)
  if (ships.some((one) => one.hp <= 0)) {
    for (const one of ships) if (one.hp <= 0) cues.push({ type: 'boom', planet: planet.id, space: true, x: one.x, y: one.y, big: SHIPS[one.kind].weight })
    planet.ships = ships.filter((one) => one.hp > 0)
  }
}

function fight(game: Game, planet: Planet, ship: Ship, cues: Cue[]): void {
  const force = SHIPS[ship.kind]
  let foe = planet.ships.find((one) => one.id === ship.foe && one.hp > 0)
  if (!foe || (game.tick + ship.id) % 7 === 0) {
    foe = choose(planet, ship)
    ship.foe = foe?.id ?? 0
  }
  if (!foe) return
  const dx = foe.x - ship.x
  const dy = foe.y - ship.y
  const far = Math.max(0.01, length(dx, dy))
  if (far <= force.range && ship.cool <= 0) {
    ship.cool = force.every
    foe.hp -= force.damage * matchup(ship.kind, foe.kind)
    cues.push({ type: 'shot', planet: planet.id, space: true, by: 'ship', kind: ship.kind, owner: ship.owner, x: ship.x, y: ship.y, tx: foe.x, ty: foe.y })
  }
  if (ship.order && !ship.order.at) {
    fly(ship, ship.order.x, ship.order.y, ship.order.pace ?? force.speed)
    if (length(ship.order.x - ship.x, ship.order.y - ship.y) < 0.6) ship.order = null
    return
  }
  if (ship.stance === 'hold') return
  if (ship.stance === 'guard' && length(foe.x, foe.y) > 14 && far > force.range) {
    // Close to home until somebody comes close to it.
    if (length(ship.x, ship.y) > 9) fly(ship, ship.x * 0.5, ship.y * 0.5, force.speed)
    return
  }
  // A dropship with people in it stays behind the ones with guns.
  const want = ship.kind === 'dropship' || ship.kind === 'miner' ? 14 : force.range * 0.75
  const side = ship.id % 2 === 0 ? 1 : -1
  if (far > want) fly(ship, foe.x, foe.y, force.speed)
  else if (far < want * 0.7) fly(ship, ship.x - dx, ship.y - dy, force.speed * 0.8)
  else fly(ship, ship.x - dy * side, ship.y + dx * side, force.speed * 0.5)
}

function choose(planet: Planet, ship: Ship): Ship | undefined {
  const told = ship.order?.at ? planet.ships.find((one) => one.id === ship.order?.at && one.hp > 0) : undefined
  if (told) return told
  if (ship.order?.at) ship.order = null
  let best: Ship | undefined
  let score = -1
  for (const one of planet.ships) {
    if (one.owner === ship.owner || one.hp <= 0) continue
    const value = matchup(ship.kind, one.kind) / (4 + length(one.x - ship.x, one.y - ship.y))
    if (value > score) [best, score] = [one, value]
  }
  return best
}

function fly(ship: Ship, x: number, y: number, speed: number): void {
  const dx = x - ship.x
  const dy = y - ship.y
  const far = length(dx, dy)
  if (far < 0.01) return
  const go = Math.min(far, speed * DT)
  ship.x += (dx / far) * go
  ship.y += (dy / far) * go
  // The planet is in the way of the middle, and the arena has an edge.
  const out = Math.max(0.01, length(ship.x, ship.y))
  const kept = Math.max(4.5, Math.min(ARENA, out))
  if (kept !== out) {
    ship.x *= kept / out
    ship.y *= kept / out
  }
}

function park(planet: Planet, ship: Ship): void {
  if (ship.order) {
    fly(ship, ship.order.x, ship.order.y, ship.order.pace ?? SHIPS[ship.kind].speed)
    if (length(ship.order.x - ship.x, ship.order.y - ship.y) < 0.4) ship.order = null
    return
  }
  if (ship.post) {
    if (length(ship.post[0] - ship.x, ship.post[1] - ship.y) > 0.4) fly(ship, ship.post[0], ship.post[1], SHIPS[ship.kind].speed * 0.6)
    return
  }
  const place = planet.ships.indexOf(ship)
  const ring = (ship.owner === planet.owner ? 8 : 15) + (place % 3) * 2.2
  const [x, y] = heading(place * 0.0833 + (place % 3) * 0.02)
  if (length(ship.x, ship.y) < ring - 0.6 || length(ship.x, ship.y) > ring + 0.6 || length(x * ring - ship.x, y * ring - ship.y) > 1.5) fly(ship, x * ring, y * ring, SHIPS[ship.kind].speed * 0.6)
}

function cannons(planet: Planet, cues: Cue[]): void {
  if (!planet.ships.some((one) => one.owner !== planet.owner)) return
  for (const cannon of planet.buildings) {
    if (cannon.kind !== 'cannon' || !works(cannon) || cannon.hp <= 0) continue
    cannon.cool = Math.max(0, cannon.cool - DT)
    if (cannon.cool > 0) continue
    let best: Ship | null = null
    for (const one of planet.ships) {
      if (one.owner === planet.owner || one.hp <= 0) continue
      if (!best || SHIPS[one.kind].weight > SHIPS[best.kind].weight) best = one
    }
    if (!best) return
    cannon.cool = CANNON.every
    best.hp -= CANNON.damage * STRENGTH[cannon.level]
    cues.push({ type: 'shot', planet: planet.id, space: true, by: 'cannon', kind: 'cannon', owner: planet.owner, x: 0, y: 0, tx: best.x, ty: best.y })
  }
}

function spread(ships: Ship[]): void {
  for (let i = 0; i < ships.length; i += 1) {
    const one = ships[i]
    for (let j = i + 1; j < ships.length; j += 1) {
      const other = ships[j]
      const dx = other.x - one.x
      const dy = other.y - one.y
      const room = one.kind === 'cruiser' || other.kind === 'cruiser' ? 3 : 1.5
      if (dx > room || dx < -room || dy > room || dy < -room) continue
      const far = length(dx, dy)
      if (far >= room) continue
      const push = (room - far) * 0.12
      const ux = far > 0.001 ? dx / far : 1
      const uy = far > 0.001 ? dy / far : 0
      one.x -= ux * push
      one.y -= uy * push
      other.x += ux * push
      other.y += uy * push
    }
  }
}
