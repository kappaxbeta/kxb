import { hpOf } from './buildings'
import { put, refusal, yieldAt } from './city'
import { purse } from './goods'
import { KEEP_AT, MIDDLE, SIDE } from './land'
import { newShip, newTroop } from './muster'
import { heading, length, pick, roll, whole, type Dice } from './random'
import { drift } from './rocks'
import { HZ, type Empire, type Game, type Level, type LordId, type Mode, type Planet, type Trait } from './state'

/** The first page of a war: who is in it, and which rocks they are fighting over. */

export const LORDS: Record<LordId, { name: string; kana: string; line: string }> = {
  chroma: { name: 'Duke Chroma', kana: 'クロマ', line: 'Shoots first. Sends flowers.' },
  static: { name: 'Madame Static', kana: 'スタティック', line: 'Builds a wall. Then another wall.' },
  cassette: { name: 'King Cassette', kana: 'カセット', line: 'Rewinds, regroups, arrives with everything.' },
}
const ORDER: LordId[] = ['chroma', 'static', 'cassette']

export type Start = { seed: number; mode: Mode; level: Level; lords: number; names?: string[] }

/** How many computers may join: a galaxy seats four empires, and people sit first. */
export const mostLords = (mode: Mode): number => (mode === 'against' ? 2 : 3)
export const leastLords = (mode: Mode): number => (mode === 'against' ? 0 : 1)

const NAMES = ['Modemia', 'Laserdisc', 'Miami Prime', 'Vector', 'Palmyra 86', 'Synthos', 'Arpeggio', 'Betamax', 'Chrome Bay', 'Dial-Up', 'Polybius', 'Sunset 9', 'Turbo', 'Hologram', 'Cyan Reef', 'Floppia', 'Pager', 'Mixtape', 'Neo Kyoto', 'Reverb']
const TRAITS: Trait[] = ['grove', 'quarry', 'forge', 'vault', 'eden', 'dust']

export function begin({ seed, mode, level, lords, names = [] }: Start): Game {
  const count = Math.max(leastLords(mode), Math.min(mostLords(mode), Math.floor(lords)))
  const people = mode === 'against' ? 2 : 1
  const game: Game = { v: 1, seed, rng: (seed ^ 0x5bd1e995) >>> 0, tick: 0, next: 1, level, mode, empires: [], planets: [], fleets: [], rocks: [], digs: [], winner: null }
  for (let id = 0; id < people + count; id += 1) {
    const person = id < people
    const lord = person ? ORDER[id] : ORDER[(id - people + (seed % 3)) % 3]
    game.empires.push(newEmpire(game, id, lord, person, person ? (names[id] ?? (id === 0 ? 'You' : 'Player 2')) : LORDS[lord].name))
  }
  galaxy(game)
  return game
}

const PEACE: Record<Level, number> = { mild: 560, fair: 420, grim: 280 }

function newEmpire(game: Game, id: number, lord: LordId, person: boolean, name: string): Empire {
  return {
    id,
    name,
    lord,
    person,
    away: false,
    goods: purse({ gold: 180, wood: 220, stone: 170, metal: 70, grain: 140 }),
    tax: 1,
    alive: true,
    pity: 0,
    sparedUntil: 0,
    nextWar: Math.round((PEACE[game.level] + roll(game) * 90) * HZ),
  }
}

function galaxy(game: Game): void {
  const homes = game.empires.length
  const total = homes * 2 + 2
  const names = [...NAMES]
  const turn = roll(game)
  for (let id = 0; id < total; id += 1) {
    const home = id < homes
    const [x, y] = home ? around(turn + id / homes, 40) : wild(game, game.planets)
    const name = names.splice(whole(game, 0, names.length - 1), 1)[0]
    const planet: Planet = {
      id,
      name,
      trait: home ? 'grove' : pick(game, TRAITS),
      seed: whole(game, 1, 2 ** 30),
      x,
      y,
      owner: home ? id : -1,
      buildings: [],
      built: 0,
      people: home ? 12 : 8,
      mood: 55,
      troops: [],
      ships: [],
      drill: [],
      drilled: 0,
      dock: [],
      docked: 0,
      fought: 0,
    }
    put(game, planet, 'keep', KEEP_AT, KEEP_AT, 1, true)
    if (home) settle(game, planet)
    else ruins(game, planet)
    game.planets.push(planet)
  }
  // One rock within reach of every home, and some for whoever gets there first.
  for (let id = 0; id < homes; id += 1) drift(game, game.planets[id])
  for (let index = 0; index < homes + 1; index += 1) drift(game)
}

const around = (turn: number, reach: number): [number, number] => {
  const [x, y] = heading(turn)
  return [Math.round(x * reach * 10) / 10, Math.round(y * reach * 10) / 10]
}

/** Somewhere nobody is yet, with room to put a name under it. */
function wild(dice: Dice, planets: readonly Planet[]): [number, number] {
  let best: [number, number] = [0, 0]
  let room = 0
  for (let tries = 0; tries < 40; tries += 1) {
    const at = around(roll(dice), 6 + roll(dice) * 36)
    const free = planets.reduce((least, one) => Math.min(least, length(one.x - at[0], (one.y - at[1]) * 1.2)), 99)
    if (free > room) [best, room] = [at, free]
    if (free > 19) break
  }
  return best
}

function settle(game: Game, planet: Planet): void {
  for (const [kind, x, y] of [['trooper', MIDDLE - 3, MIDDLE + 3], ['trooper', MIDDLE, MIDDLE + 3], ['trooper', MIDDLE + 3, MIDDLE + 3]] as const) planet.troops.push(newTroop(game, kind, planet.owner, x, y))
  planet.ships.push(newShip(game, 'fighter', planet.owner, 8, 0))
}

/** A wild planet has a citadel, whoever is left in it, and something worth having. */
function ruins(game: Game, planet: Planet): void {
  const far = Math.min(...game.empires.map((_, id) => length(planet.x - game.planets[id].x, planet.y - game.planets[id].y)))
  const guards = 3 + Math.round(far / 9) + whole(game, 0, 2)
  for (let index = 0; index < guards; index += 1) {
    const [x, y] = heading(index / guards)
    planet.troops.push(newTroop(game, pick(game, ['trooper', 'trooper', 'blade', 'sniper'] as const), -1, MIDDLE + x * 3.4, MIDDLE + y * 3.4))
  }
  planet.buildings[0].hp = hpOf('keep', 1) * 0.6
  const worth = { grove: 'lumber', quarry: 'quarry', forge: 'mine', vault: 'goldmine', eden: 'farm', dust: 'home' } as const
  for (const kind of [worth[planet.trait], 'home', 'tower', far > 26 ? 'tower' : 'home'] as const) {
    const at = findSpot(game, planet, kind)
    if (at) put(game, planet, kind, at[0], at[1], 1, true)
  }
}

/**
 * A good place for something: where it digs best, near the citadel, with a
 * cell's breadth left round it so that people can still walk.
 */
export function findSpot(dice: Dice, planet: Planet, kind: Parameters<typeof refusal>[1]): [number, number] | null {
  let best: [number, number] | null = null
  let score = -99
  const size = kind === 'yard' ? 3 : kind === 'tower' ? 1 : 2
  for (let y = 3; y < SIDE - 3; y += 1) {
    for (let x = 3; x < SIDE - 3; x += 1) {
      if (refusal(planet, kind, x, y)) continue
      const far = length(x + size / 2 - MIDDLE, y + size / 2 - MIDDLE)
      const value = yieldAt(planet, kind, x, y) * 14 - (kind === 'tower' ? Math.abs(far - 5.5) * 2 : far) + roll(dice) * 1.5
      if (value <= score || !roomy(planet, x, y, size)) continue
      best = [x, y]
      score = value
    }
  }
  return best
}

function roomy(planet: Planet, x: number, y: number, size: number): boolean {
  for (const one of planet.buildings) {
    if (one.kind === 'street') continue
    const theirs = one.kind === 'keep' || one.kind === 'yard' ? 3 : one.kind === 'tower' || one.kind === 'wall' || one.kind === 'gate' ? 1 : 2
    // The citadel wants a wider square in front of it than a mill does.
    const gap = one.kind === 'keep' ? 2 : 1
    if (x < one.x + theirs + gap && one.x < x + size + gap && y < one.y + theirs + gap && one.y < y + size + gap) return false
  }
  return true
}
