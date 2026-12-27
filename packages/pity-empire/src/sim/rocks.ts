import { gain, type Good } from './goods'
import { shelvesOf } from './city'
import { between, heading, length, pick, roll, whole, type Dice } from './random'
import { planetsOf, secs, type Cue, type Dig, type Empire, type Game, type Planet, type Rock } from './state'

/**
 * Asteroids: the part of the galaxy nobody has to be thrown out of.
 *
 * A miner flies out, drills, flies home and does it again until the rock is
 * gone or somebody calls it back. A used-up rock is replaced by another one
 * drifting in somewhere else, so a small empire can live off the sky while the
 * big ones fight over the ground.
 */

/** What one miner brings home from one trip. */
export const HOLD: Record<Rock['good'], number> = { metal: 26, stone: 34, gold: 18 }
const DRILLING = 11

export const tripOf = (planet: Planet, rock: Rock): number => 4 + length(rock.x - planet.x, rock.y - planet.y) * 0.32

export function drift(game: Game, near?: Planet): void {
  let at: [number, number] = [0, 0]
  let room = -1
  for (let tries = 0; tries < 30; tries += 1) {
    const [x, y] = heading(roll(game))
    const reach = near ? between(game, 9, 13) : between(game, 10, 48)
    const spot: [number, number] = [(near?.x ?? 0) + x * reach, (near?.y ?? 0) + y * reach]
    const free = Math.min(
      ...game.planets.map((one) => length(one.x - spot[0], one.y - spot[1])),
      ...game.rocks.map((one) => length(one.x - spot[0], one.y - spot[1])),
    )
    if (free > room && length(spot[0], spot[1]) < 52) [at, room] = [spot, free]
    if (free > 9) break
  }
  const good = near ? 'metal' : pick(game as Dice, ['metal', 'metal', 'stone', 'gold'] as const)
  const left = good === 'gold' ? whole(game, 500, 900) : whole(game, 900, 1700)
  game.rocks.push({ id: game.next, x: Math.round(at[0] * 10) / 10, y: Math.round(at[1] * 10) / 10, good, left, full: left })
  game.next += 1
}

export function mine(game: Game, empire: Empire, planet: Planet, rockId: number, ids: readonly number[]): string | null {
  const rock = game.rocks.find((one) => one.id === rockId)
  if (!rock) return 'That rock is gone.'
  const ships = planet.ships.filter((one) => one.owner === empire.id && one.kind === 'miner' && ids.includes(one.id))
  if (ships.length === 0) return 'Only miners can do that. Shipyards build them.'
  planet.ships = planet.ships.filter((one) => !ships.includes(one))
  for (const ship of ships) {
    ship.order = null
    ship.post = null
  }
  const total = secs(tripOf(planet, rock))
  game.digs.push({ id: game.next, owner: empire.id, planet: planet.id, rock: rockId, ships, phase: 'out', left: total, total, load: 0, last: false })
  game.next += 1
  return null
}

/** They finish the way home first. */
export function recall(game: Game, empire: Empire, id: number): string | null {
  const dig = game.digs.find((one) => one.id === id && one.owner === empire.id)
  if (!dig) return 'They are already back.'
  dig.last = true
  if (dig.phase === 'out') turnBack(dig, dig.total - dig.left)
  return null
}

function turnBack(dig: Dig, left: number): void {
  dig.phase = 'back'
  dig.left = Math.max(1, left)
}

export function digging(game: Game, cues: Cue[]): void {
  if (game.digs.length === 0) return
  const home: Dig[] = []
  for (const dig of game.digs) {
    dig.left -= 1
    if (dig.left > 0) continue
    const rock = game.rocks.find((one) => one.id === dig.rock)
    if (dig.phase === 'out') {
      if (!rock) {
        dig.last = true
        turnBack(dig, dig.total)
        continue
      }
      dig.phase = 'dig'
      dig.left = secs(DRILLING)
    } else if (dig.phase === 'dig') {
      dig.good = rock?.good
      dig.load = rock ? Math.min(rock.left, HOLD[rock.good] * dig.ships.length) : 0
      if (rock) rock.left -= dig.load
      if (!rock || rock.left <= 0) dig.last = true
      if (rock && rock.left <= 0) {
        game.rocks = game.rocks.filter((one) => one !== rock)
        drift(game)
        cues.push({ type: 'spent', owner: dig.owner })
      }
      turnBack(dig, dig.total)
    } else if (deliver(game, dig, cues)) home.push(dig)
  }
  if (home.length > 0) game.digs = game.digs.filter((one) => !home.includes(one))
}

/** True when this trip was the last one. */
function deliver(game: Game, dig: Dig, cues: Cue[]): boolean {
  const mine = planetsOf(game, dig.owner)
  // The planet they left may have changed hands while they were out.
  if (game.planets[dig.planet].owner !== dig.owner) {
    if (mine.length === 0) return true
    dig.planet = mine[0].id
    dig.last = true
  }
  if (dig.load > 0 && dig.good) {
    gain(game.empires[dig.owner].goods, dig.good as Good, dig.load, shelvesOf(game, dig.owner).stuff)
    cues.push({ type: 'hauled', owner: dig.owner, good: dig.good, amount: dig.load })
    dig.load = 0
  }
  if (!dig.last) {
    dig.phase = 'out'
    dig.left = dig.total
    return false
  }
  const planet = game.planets[dig.planet]
  dig.ships.forEach((ship, index) => {
    ship.x = 9 + index * 1.5
    ship.y = 9
    planet.ships.push(ship)
  })
  return true
}
