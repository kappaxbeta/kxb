import { hpOf } from './buildings'
import { put } from './city'
import { GOODS } from './goods'
import { roll } from './random'
import { cityOf, HZ, planetsOf, type Cue, type Game, type Planet } from './state'

/**
 * What it means to lose a planet, and to take one.
 *
 * The city stays where it is and changes its flag. Whoever still stood on it
 * for the other side goes home, wherever that is now. An empire with no planet
 * left is out of the war, and its ships with it.
 */
export function conquer(game: Game, planet: Planet, by: number, cues: Cue[]): void {
  const from = planet.owner
  const loser = game.empires[from]
  const winner = game.empires[by]
  const had = loser ? planetsOf(game, from).length : 0

  planet.owner = by
  planet.troops = planet.troops.filter((one) => one.owner === by)
  for (const one of planet.troops) {
    one.order = null
    one.stance = 'guard'
    one.post = [one.x, one.y]
  }
  for (const ship of planet.ships) ship.order = null
  planet.drill = []
  planet.dock = []
  planet.drilled = 0
  planet.docked = 0
  const city = cityOf(planet) ?? put(game, planet, 'keep', 17, 17, 1, true)
  city.hp = hpOf('keep', city.level) * 0.5
  city.work = 0
  planet.buildings = planet.buildings.filter((one) => one === city || one.hp > 0)
  for (const one of planet.buildings) one.cool = 0
  planet.built += 1
  planet.people = Math.max(6, planet.people * 0.6)
  planet.mood = 42

  if (loser) {
    for (const good of GOODS) {
      const loot = (loser.goods[good] * 0.5) / had
      loser.goods[good] -= loot
      winner.goods[good] += loot
    }
  }
  cues.push({ type: 'taken', planet: planet.id, from, by })
  if (loser) {
    if (had === 1) fall(game, from, by, cues)
    else if (loser.person && !winner.person) feelSorry(game, from, by, cues)
  }
}

function fall(game: Game, empire: number, by: number, cues: Cue[]): void {
  game.empires[empire].alive = false
  game.fleets = game.fleets.filter((fleet) => fleet.owner !== empire)
  game.digs = game.digs.filter((dig) => dig.owner !== empire)
  for (const planet of game.planets) {
    planet.ships = planet.ships.filter((ship) => ship.owner !== empire)
    planet.troops = planet.troops.filter((troop) => troop.owner !== empire)
  }
  cues.push({ type: 'fallen', empire, by })
  const left = game.empires.filter((one) => one.alive)
  // With every person out of it there is nobody to finish the war for.
  const people = left.filter((one) => one.person)
  if (left.length === 1 || people.length === 0) {
    game.winner = left.length === 1 ? left[0].id : by
    cues.push({ type: 'won', empire: game.winner })
  }
}

/**
 * The joke of the series, and the reason a lost planet is not a lost evening:
 * they feel bad about it. A basket arrives and nobody attacks for a while, and
 * the more you lose the longer that lasts.
 */
export function feelSorry(game: Game, empire: number, by: number, cues: Cue[]): void {
  const sorry = game.empires[empire]
  sorry.pity = Math.min(3, sorry.pity + 1)
  sorry.sparedUntil = Math.max(sorry.sparedUntil, game.tick + (60 + 60 * sorry.pity) * HZ)
  const basket = 60 + 60 * sorry.pity + Math.floor(roll(game) * 20)
  for (const good of ['gold', 'wood', 'stone', 'metal', 'grain'] as const) sorry.goods[good] += good === 'metal' ? basket / 2 : basket
  cues.push({ type: 'pity', empire, by })
}
