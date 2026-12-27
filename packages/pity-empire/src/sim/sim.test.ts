import { describe, expect, it } from 'bun:test'
import {
  begin, bedsOn, centre, cityOf, crewsOn, flowOf, gridOf, HALF, HZ, jobsOf, landOf, landRefusal, musterLimit, musterOf, obey, places, planetsOf, purse, refusal, shelvesOf,
  SIDE, step, VOID, yieldAt, type BuildingKind, type Command, type Cue, type Game, type Planet,
} from '.'
import { findSpot, put } from '.'
import { newShip, newTroop } from './muster'

const quiet = (over: Partial<Parameters<typeof begin>[0]> = {}): Game => {
  const game = begin({ seed: 4242, mode: 'solo', level: 'fair', lords: 1, ...over })
  // Nobody starts anything while a test is looking at something else.
  for (const empire of game.empires) empire.nextWar = 1e9
  return game
}
const rich = (game: Game): Game => {
  game.empires[0].goods = purse({ gold: 9000, wood: 9000, stone: 9000, metal: 9000, grain: 900, meals: 900 })
  return game
}
const run = (game: Game, seconds: number): Cue[] => {
  const cues: Cue[] = []
  for (let index = 0; index < seconds * HZ; index += 1) cues.push(...step(game))
  return cues
}
const tell = (game: Game, command: Command, empire = 0) => obey(game, empire, command, [])
const raise = (game: Game, planet: Planet, kind: BuildingKind) => {
  const at = findSpot(game, planet, kind)!
  return put(game, planet, kind, at[0], at[1], 1, true)
}

describe('the ground', () => {
  it('gives every home wood, stone, metal and gold to dig, and a way in', () => {
    for (let seed = 1; seed < 60; seed += 1) {
      const game = begin({ seed, mode: 'solo', level: 'fair', lords: 3 })
      for (const planet of game.planets) {
        for (const kind of ['lumber', 'quarry', 'mine', 'goldmine', 'farm'] as const) expect(findSpot(game, planet, kind), `${kind} on seed ${seed}`).not.toBeNull()
        expect(landOf(planet)[HALF * SIDE + HALF]).not.toBe(VOID)
      }
    }
  }, 60_000)

  it('refuses what cannot stand, and says why', () => {
    const game = quiet()
    const home = game.planets[0]
    expect(refusal(home, 'home', 26, 26)).toContain('already standing')
    expect(refusal(home, 'home', 0, 0)).toContain('edge')
    expect(refusal(home, 'quarry', 29, 25)).toContain('its own field')
    expect(refusal(home, 'yard', 32, 32)).toContain('level 2')
    game.empires[0].goods = purse()
    const at = findSpot(game, home, 'home')!
    expect(tell(game, { do: 'build', planet: 0, kind: 'home', x: at[0], y: at[1] })).toBe('Not enough wood.')
  })
})

describe('a city', () => {
  it('feeds, taxes and grows its people, and starves them without food', () => {
    const game = quiet()
    const home = game.planets[0]
    raise(game, home, 'home')
    const gold = game.empires[0].goods.gold
    run(game, 40)
    expect(home.people).toBeGreaterThan(18)
    expect(game.empires[0].goods.gold).toBeGreaterThan(gold)
    game.empires[0].goods = purse({ gold: 100 })
    const before = home.people
    run(game, 100)
    expect(home.people).toBeLessThan(before)
  })

  it('turns grain into flour into meals, and grain into beer', () => {
    const game = quiet()
    const home = game.planets[0]
    home.people = 14
    for (const kind of ['home', 'farm', 'farm', 'mill', 'diner', 'brewery'] as const) raise(game, home, kind)
    run(game, 60)
    const { goods } = game.empires[0]
    expect(goods.meals).toBeGreaterThan(0)
    expect(goods.beer).toBeGreaterThan(0)
  })

  it('works harder on a street, and grows homes only beside one', () => {
    const game = rich(quiet())
    const home = game.planets[0]
    const house = put(game, home, 'home', 29, 25, 1, true)
    cityOf(home)!.level = 3
    expect(tell(game, { do: 'upgrade', planet: 0, id: house.id })).toContain('street')
    expect(tell(game, { do: 'lay', planet: 0, kind: 'street', cells: [[28, 26]] })).toBeNull()
    expect(gridOf(home).joined.has(house.id)).toBe(true)
    const beds = bedsOn(home)
    expect(tell(game, { do: 'upgrade', planet: 0, id: house.id })).toBeNull()
    run(game, 20)
    expect(bedsOn(home)).toBeGreaterThan(beds)
    expect(tell(game, { do: 'upgrade', planet: 0, id: house.id })).toBeNull()
  })

  it('sends people where they are told to work', () => {
    const game = quiet()
    const home = game.planets[0]
    home.people = 4
    const farm = raise(game, home, 'farm')
    const wood = raise(game, home, 'lumber')
    expect(tell(game, { do: 'staff', planet: 0, id: farm.id, count: 3 })).toBeNull()
    expect(crewsOn(home).get(farm.id)).toBe(3)
    expect(crewsOn(home).get(wood.id)).toBe(1)
    tell(game, { do: 'staff', planet: 0, id: farm.id, count: 0 })
    expect(flowOf(game, game.empires[0]).grain).toBeLessThanOrEqual(0)
    expect(crewsOn(home).get(wood.id)).toBe(jobsOf(wood))
  })

  it('has a warehouse for goods and a food hall for food', () => {
    const game = quiet()
    const before = shelvesOf(game, 0)
    raise(game, game.planets[0], 'depot')
    expect(shelvesOf(game, 0).stuff).toBeGreaterThan(before.stuff)
    expect(shelvesOf(game, 0).food).toBe(before.food)
    raise(game, game.planets[0], 'granary')
    expect(shelvesOf(game, 0).food).toBeGreaterThan(before.food)
  })
})

describe('an army', () => {
  it('is trained from the people, up to what can be led, and paid back when called off', () => {
    const game = rich(quiet())
    const home = game.planets[0]
    raise(game, home, 'barracks')
    const people = home.people
    expect(tell(game, { do: 'train', planet: 0, kind: 'trooper', count: 2 })).toBeNull()
    expect(home.people).toBe(people - 2)
    expect(tell(game, { do: 'cancel', planet: 0, kind: 'trooper' })).toBeNull()
    run(game, 6)
    expect(home.troops.filter((one) => one.owner === 0)).toHaveLength(4)
    home.people = 500
    for (let index = 0; index < 20; index += 1) tell(game, { do: 'train', planet: 0, kind: 'trooper', count: 12 }), run(game, 50)
    expect(musterOf(game, 0)).toBeLessThanOrEqual(musterLimit(game, 0))
  })

  it('goes round its own walls and through its own gates', () => {
    const game = rich(quiet())
    const home = game.planets[0]
    const cells: [number, number][] = []
    for (let x = 20; x <= 32; x += 1) for (let y = 20; y <= 32; y += 1) if (x === 20 || x === 32 || y === 20 || y === 32) cells.push([x, y])
    tell(game, { do: 'lay', planet: 0, kind: 'wall', cells })
    const [troop] = home.troops
    tell(game, { do: 'march', planet: 0, ids: [troop.id], x: 26.5, y: 35.5 })
    run(game, 15)
    expect(troop.y).toBeLessThan(32)
    expect(tell(game, { do: 'lay', planet: 0, kind: 'gate', cells: [[26, 32]] })).toBeNull()
    tell(game, { do: 'march', planet: 0, ids: [troop.id], x: 26.5, y: 35.5 })
    run(game, 15)
    expect(troop.y).toBeGreaterThan(33)
  })

  it('stands in the shape it was asked for, the slow ones keeping up', () => {
    for (const shape of ['square', 'diamond', 'wedge', 'line'] as const) {
      const game = quiet()
      const home = game.planets[0]
      home.ships = Array.from({ length: 13 }, (_, index) => newShip(game, index < 2 ? 'cruiser' : 'fighter', 0, -14, index - 6))
      tell(game, { do: 'steer', planet: 0, ids: home.ships.map((one) => one.id), x: 12, y: 0, shape })
      run(game, 25)
      const wide = Math.max(...home.ships.map((one) => one.y)) - Math.min(...home.ships.map((one) => one.y))
      const deep = Math.max(...home.ships.map((one) => one.x)) - Math.min(...home.ships.map((one) => one.x))
      if (shape === 'diamond') expect(Math.abs(wide - deep)).toBeLessThan(1.5)
      if (shape === 'line') expect(wide).toBeGreaterThan(deep * 3)
      expect(new Set(places(shape, 25).map(String)).size).toBe(25)
    }
  })

  it('attacks, guards its post or holds, as it was told', () => {
    const outcome = (stance: 'attack' | 'guard' | 'hold') => {
      const game = quiet()
      const home = game.planets[0]
      home.troops = [newTroop(game, 'blade', 0, 26.5, 30.5)]
      const foe = newTroop(game, 'walker', 1, 26.5, 41)
      foe.stance = 'hold'
      home.troops.push(foe)
      tell(game, { do: 'stance', planet: 0, ids: [home.troops[0].id], stance })
      run(game, 4)
      return home.troops[0].y
    }
    expect(outcome('attack')).toBeGreaterThan(35)
    expect(outcome('guard')).toBeLessThan(32)
    expect(outcome('hold')).toBeCloseTo(30.5, 1)
  })
})

describe('a war', () => {
  it('flies, clears the sky, lands, breaks in and takes the planet with its goods', () => {
    const game = rich(quiet())
    const [home, theirs] = [game.planets[0], game.planets[1]]
    game.empires[1].goods.gold = 1000
    home.ships = [newShip(game, 'dropship', 0, 6, 0), newShip(game, 'dropship', 0, 7, 0), ...Array.from({ length: 8 }, () => newShip(game, 'frigate', 0, 8, 0))]
    home.troops = Array.from({ length: 16 }, () => newTroop(game, 'blade', 0, 26.5, 30.5))
    expect(landRefusal(theirs, 0)).toContain('aboard')
    expect(tell(game, { do: 'launch', from: 0, to: 1, ships: home.ships.map((one) => one.id), troops: { blade: 16 } })).toBeNull()
    expect(home.troops).toHaveLength(0)
    run(game, 60)
    expect(theirs.ships.every((one) => one.owner === 0)).toBe(true)
    expect(tell(game, { do: 'land', planet: 1, side: 0 })).toBeNull()
    const cues = run(game, 90)
    expect(theirs.owner).toBe(0)
    expect(cues.some((cue) => cue.type === 'fallen' && cue.empire === 1)).toBe(true)
    expect(game.winner).toBe(0)
  })

  it('has fighters beat cruisers, cruisers beat frigates and frigates beat fighters, for the same metal', () => {
    const duel = (one: 'fighter' | 'frigate' | 'cruiser', many: number, other: 'fighter' | 'frigate' | 'cruiser', few: number) => {
      const game = quiet()
      const { ships } = game.planets[0]
      ships.length = 0
      for (let index = 0; index < many; index += 1) ships.push(newShip(game, one, 0, -10, index * 1.5 - many * 0.7))
      for (let index = 0; index < few; index += 1) ships.push(newShip(game, other, 1, 10, index * 1.5 - few * 0.7))
      run(game, 120)
      return game.planets[0].ships.every((ship) => ship.owner === 0)
    }
    expect(duel('fighter', 14, 'cruiser', 2)).toBe(true)
    expect(duel('cruiser', 2, 'frigate', 6)).toBe(true)
    expect(duel('frigate', 5, 'fighter', 12)).toBe(true)
  })

  it('makes a lord feel bad about beating a person: a basket, and some peace', () => {
    const game = quiet()
    game.planets[3].owner = 0
    game.planets[3].troops = Array.from({ length: 12 }, () => newTroop(game, 'walker', 1, 26.5, 29))
    for (const one of game.planets[3].troops) one.stance = 'attack'
    const before = game.empires[0].goods.wood
    const cues = run(game, 20)
    expect(cues.some((cue) => cue.type === 'pity' && cue.empire === 0)).toBe(true)
    expect(game.empires[0].goods.wood).toBeGreaterThan(before)
    expect(game.empires[0].sparedUntil).toBeGreaterThan(game.tick)
  })

  it('digs asteroids until they are gone, and then another drifts in', () => {
    const game = quiet()
    const home = game.planets[0]
    const rock = game.rocks[0]
    rock.left = 60
    const count = game.rocks.length
    home.ships = [newShip(game, 'miner', 0, 8, 0), newShip(game, 'miner', 0, 9, 0)]
    const metal = game.empires[0].goods.metal
    expect(tell(game, { do: 'mine', planet: 0, rock: rock.id, ships: home.ships.map((one) => one.id) })).toBeNull()
    run(game, 120)
    expect(game.empires[0].goods.metal).toBeCloseTo(metal + 60, 5)
    expect(game.rocks).toHaveLength(count)
    expect(game.rocks.includes(rock)).toBe(false)
    expect(home.ships.filter((one) => one.kind === 'miner')).toHaveLength(2)
  })

  it('is over within reason when the computer plays every chair, and never breaks a number', () => {
    let done = 0
    for (const seed of [11, 22, 33]) {
      const game = begin({ seed, mode: 'solo', level: 'fair', lords: 1 })
      game.empires[0].away = true
      while (game.winner === null && game.tick < 70 * 60 * HZ) step(game)
      if (game.winner !== null) done += 1
      for (const planet of game.planets) {
        expect(Number.isFinite(planet.people + planet.mood)).toBe(true)
        for (const one of planet.troops) expect(Number.isFinite(one.x + one.y + one.hp)).toBe(true)
      }
    }
    expect(done).toBeGreaterThanOrEqual(2)
  }, 60_000)
})

describe('a save', () => {
  it('plays on exactly as the game it was taken from', () => {
    const game = begin({ seed: 99, mode: 'solo', level: 'grim', lords: 2 })
    game.empires[0].away = true
    // Into the middle of a war, where anything forgotten would show.
    run(game, 14 * 60)
    const copy = JSON.parse(JSON.stringify(game)) as Game
    run(game, 180)
    run(copy, 180)
    expect(JSON.stringify(copy)).toBe(JSON.stringify(game))
  }, 60_000)

  it('stays a size worth sending', () => {
    const game = begin({ seed: 5, mode: 'solo', level: 'fair', lords: 3 })
    game.empires[0].away = true
    run(game, 30 * 60)
    expect(JSON.stringify(game).length).toBeLessThan(400_000)
  }, 60_000)
})

it('shrugs at nonsense from a wire', () => {
  const game = quiet()
  const before = JSON.stringify(game)
  for (const bad of [{ do: 'build', planet: 0, kind: 'constructor', x: 1, y: 1 }, { do: 'train', planet: 0, kind: 'toString', count: 1 }, { do: 'march', planet: 0, ids: null, x: 1, y: 2 }, { do: 'tax', tax: 9 }, { do: 'land', planet: 77, side: 0 }, { do: 'lay', planet: 0, kind: 'keep', cells: [[1, 1]] }, { do: 'staff', planet: 0, id: 1, count: 0.5 }, { do: 'what', planet: 0 }]) {
    expect(typeof tell(game, bad as unknown as Command)).toBe('string')
  }
  expect(JSON.stringify(game)).toBe(before)
  expect(yieldAt(game.planets[0], 'home', 1, 1)).toBe(1)
  expect(centre({ kind: 'keep', x: 25, y: 25 })).toEqual([26.5, 26.5])
  expect(planetsOf(game, 0)).toHaveLength(1)
})

it('tears down what is tapped, and only what was laid along a stroke', () => {
  const game = rich(quiet())
  const [planet] = game.planets
  const home = raise(game, planet, 'home')
  const row = Array.from({ length: 3 }, (_, index): [number, number] => [home.x + index - 1, home.y + 2]).filter(([x, y]) => refusal(planet, 'street', x, y) === null)
  expect(row.length).toBeGreaterThan(1)
  expect(tell(game, { do: 'lay', planet: 0, kind: 'street', cells: row })).toBeNull()
  const kinds = () => planet.buildings.map((one) => one.kind)
  const { stone } = game.empires[0].goods
  // Along the street and over the house: the street goes, the house stays.
  expect(tell(game, { do: 'clear', planet: 0, cells: [[home.x, home.y], ...row] })).toBeNull()
  expect(kinds()).not.toContain('street')
  expect(kinds()).toContain('home')
  expect(tell(game, { do: 'clear', planet: 0, cells: [[home.x, home.y]] })).toBeNull()
  expect(kinds()).not.toContain('home')
  expect(game.empires[0].goods.stone).toBeGreaterThan(stone)
  const keep = cityOf(planet)!
  expect(tell(game, { do: 'clear', planet: 0, cells: [[keep.x, keep.y]] })).toBe('Not the citadel.')
  expect(typeof tell(game, { do: 'clear', planet: 0, cells: [[home.x, home.y]] })).toBe('string')
  expect(typeof tell(game, { do: 'clear', planet: 0, cells: 'all' } as unknown as Command)).toBe('string')
})
