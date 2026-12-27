import { describe, expect, it } from 'bun:test'
import {
  at, begin, CALM, codeOf, CONDOLENCES, GUESTS, HIGH, HZ, landOf, LIGHTS, NIGHT, obey, readGame, REWIND_BY, secondsOf, seedFromCode, SORRY_AFTER, spotOn, step, SYMPATHY, TOWERS, WIDE,
  type Cue, type Game, type GuestKind,
} from '.'

const alone = (seed = 5): Game => {
  // Two people who do nothing at all: only what a test does happens.
  const game = begin({ seed, level: 'fair', builder: { person: 'ann', name: 'ANN' }, sender: { person: 'bob', name: 'BOB' } })
  game.coins = 5000
  game.hype = 5000
  return game
}
const run = (game: Game, seconds: number): Cue[] => {
  const cues: Cue[] = []
  for (let left = seconds * HZ; left > 0; left -= 1) cues.push(...step(game))
  return cues
}
const freeCells = (game: Game) => landOf(game.seed).ground.flatMap((kind, index) => (kind === 'free' ? [{ x: index % WIDE, y: Math.floor(index / WIDE) }] : []))
const besideRoad = (game: Game) => {
  const { ground } = landOf(game.seed)
  return freeCells(game).find(({ x, y }) => x > 1 && x < 7 && y > 0 && y < HIGH - 1 && ground[at(x, y - 1)] === 'road')!
}

describe('the land', () => {
  it('is the same for everybody with the code, and its roads join up', () => {
    for (let seed = 0; seed < 300; seed += 1) {
      const land = landOf(seed)
      for (const { cells } of land.roads) {
        expect(cells[0][0]).toBe(0)
        expect(cells[cells.length - 1]).toEqual(land.tower)
        for (let index = 1; index < cells.length; index += 1) expect(Math.abs(cells[index][0] - cells[index - 1][0]) + Math.abs(cells[index][1] - cells[index - 1][1])).toBe(1)
        expect(new Set(cells.map(([x, y]) => at(x, y))).size).toBe(cells.length)
      }
      expect(land.ground.filter((kind) => kind === 'free' || kind === 'glow').length).toBeGreaterThan(50)
    }
    expect(seedFromCode(codeOf(123456))).toBe(123456)
  })
})

describe('building', () => {
  it('costs what it says, only where something can stand, and pays some of it back', () => {
    const game = alone()
    const spot = besideRoad(game)
    expect(obey(game, 0, { do: 'build', kind: 'palm', ...spot }, [])).toBeNull()
    expect(game.coins).toBe(5000 - TOWERS.palm.cost)
    expect(obey(game, 0, { do: 'build', kind: 'palm', ...spot }, [])).toBeTruthy()
    const [x, y] = landOf(game.seed).roads[0].cells[3]
    expect(obey(game, 0, { do: 'build', kind: 'palm', x, y }, [])).toBeTruthy()
    const { id } = game.towers[0]
    expect(obey(game, 0, { do: 'upgrade', id }, [])).toBeNull()
    expect(obey(game, 0, { do: 'upgrade', id }, [])).toBeNull()
    expect(obey(game, 0, { do: 'upgrade', id }, [])).toBeTruthy()
    const before = game.coins
    expect(obey(game, 0, { do: 'sell', id }, [])).toBeNull()
    expect(game.coins).toBeGreaterThan(before)
    expect(game.coins).toBeLessThan(5000)
  })

  it('refuses nonsense from the wire', () => {
    const game = alone()
    const was = JSON.stringify(game)
    for (const bad of [{ do: 'build', kind: 'toString', x: 1, y: 1 }, { do: 'build', kind: 'palm', x: 1.5, y: 2 }, { do: 'build', kind: 'palm', x: '1', y: 2 }, { do: 'fly' }]) expect(obey(game, 0, bad as never, [])).toBeTruthy()
    for (const bad of [{ do: 'send', kind: 'constructor', gate: 0 }, { do: 'send', kind: 'skater', gate: 7 }, { do: 'glitch', x: Number.NaN, y: 0 }]) expect(obey(game, 1, bad as never, [])).toBeTruthy()
    expect(JSON.stringify(game)).toBe(was)
  })

  it('stops somebody on the road, and pays for it', () => {
    const game = alone()
    for (const { x, y } of freeCells(game).slice(0, 40)) obey(game, 0, { do: 'build', kind: 'palm', x, y }, [])
    obey(game, 1, { do: 'send', kind: 'mannequin', gate: 0 }, [])
    obey(game, 1, { do: 'send', kind: 'dolphin', gate: 0 }, [])
    const cues = run(game, CALM + 45)
    expect(cues.some((cue) => cue.type === 'fallen' && cue.kind === 'mannequin')).toBe(true)
    expect(game.lights).toBe(LIGHTS)
  })

  it('has boomboxes that cannot reach a dolphin, and palms that can', () => {
    for (const [kind, reaches] of [['boombox', false], ['palm', true]] as const) {
      const game = alone()
      run(game, CALM + 41)
      for (const { x, y } of freeCells(game)) obey(game, 0, { do: 'build', kind, x, y }, [])
      obey(game, 1, { do: 'send', kind: 'dolphin', gate: 0 }, [])
      expect(run(game, 25).some((cue) => cue.type === 'hit')).toBe(reaches)
    }
  })
})

describe('sending', () => {
  it('costs hype, pays a little for ever, and keeps some guests for later', () => {
    const game = alone()
    expect(obey(game, 1, { do: 'send', kind: 'manager', gate: 0 }, [])).toBe('Not before 3 AM')
    expect(obey(game, 1, { do: 'send', kind: 'skater', gate: 1 }, [])).toBeNull()
    expect(game.hype).toBe(5000 - GUESTS.skater.cost)
    expect(game.buzz).toBeGreaterThan(0)
  })

  it('waits outside until midnight, then walks to the tower and puts lights out', () => {
    const game = alone()
    for (let index = 0; index < 4; index += 1) obey(game, 1, { do: 'send', kind: 'skater', gate: 0 }, [])
    run(game, CALM - 1)
    expect(game.guests.every((one) => one.along < 0)).toBe(true)
    run(game, 40)
    expect(game.lights).toBe(LIGHTS - 4)
    expect(game.tally.through).toBe(4)
  })

  it('goes round every corner on foot and none in the air', () => {
    const land = landOf(9)
    const [x, y] = spotOn(land, 0, land.roads[0].long, false)
    expect([x, y]).toEqual([...land.tower])
    expect(spotOn(land, 0, 999, true)).toEqual([...land.tower])
  })
})

describe('each side has its own things to do', () => {
  it('and cannot do the other one’s', () => {
    const game = alone()
    expect(obey(game, 1, { do: 'build', kind: 'palm', ...besideRoad(game) }, [])).toBeTruthy()
    expect(obey(game, 0, { do: 'send', kind: 'skater', gate: 0 }, [])).toBeTruthy()
  })

  it('winds everybody back', () => {
    const game = alone()
    obey(game, 1, { do: 'send', kind: 'mannequin', gate: 0 }, [])
    run(game, CALM + 12)
    game.tricks[0] = 0
    const [{ along }] = game.guests
    expect(obey(game, 0, { do: 'rewind' }, [])).toBeNull()
    expect(game.guests[0].along).toBeCloseTo(along - REWIND_BY)
    expect(obey(game, 0, { do: 'rewind' }, [])).toBeTruthy()
  })

  it('switches towers off for a while', () => {
    const game = alone()
    const spot = besideRoad(game)
    obey(game, 0, { do: 'build', kind: 'palm', ...spot }, [])
    game.tricks[1] = 0
    expect(obey(game, 1, { do: 'glitch', ...spot }, [])).toBeNull()
    expect(game.towers[0].dark).toBeGreaterThan(0)
    run(game, CALM + 6)
    expect(game.towers[0].dark).toBe(0)
  })
})

describe('pity', () => {
  it('pays the builder for a light that went out', () => {
    const game = alone()
    obey(game, 1, { do: 'send', kind: 'skater', gate: 0 }, [])
    const cues = run(game, CALM + 40)
    expect(cues).toContainEqual({ type: 'pity', side: 0, amount: CONDOLENCES })
  })

  it('cheers the sender up after enough of them have fallen for nothing', () => {
    const game = alone()
    for (const { x, y } of freeCells(game)) obey(game, 0, { do: 'build', kind: 'palm', x, y }, [])
    for (let index = 0; index < SORRY_AFTER; index += 1) obey(game, 1, { do: 'send', kind: 'skater', gate: 0 }, [])
    expect(run(game, CALM + 40)).toContainEqual({ type: 'pity', side: 1, amount: SYMPATHY })
  })
})

describe('a night', () => {
  it('ends at sunrise for whoever built, and earlier for whoever sent enough', () => {
    const quiet = alone()
    run(quiet, NIGHT + 1)
    expect(quiet.winner).toBe(0)
    const loud = alone()
    for (let index = 0; index < LIGHTS; index += 1) obey(loud, 1, { do: 'send', kind: 'skater', gate: 0 }, [])
    run(loud, 60)
    expect(loud.winner).toBe(1)
    expect(secondsOf(loud)).toBeLessThan(NIGHT)
  })

  it('goes both ways between two computers, and nobody ends up owing anything', () => {
    const won = [0, 0]
    for (let seed = 0; seed < 24; seed += 1) {
      const game = begin({ seed: seed * 101, level: 'fair', builder: null, sender: null })
      while (game.winner === null) {
        step(game)
        if (game.coins < 0 || game.hype < 0 || !Number.isFinite(game.coins + game.hype)) throw new Error(`broke at ${game.tick}`)
      }
      won[game.winner] += 1
    }
    expect(Math.min(...won)).toBeGreaterThan(3)
  }, 20_000)

  it('is the same night when it has been through JSON', () => {
    const one = begin({ seed: 42, level: 'grim', builder: null, sender: null })
    run(one, 90)
    const two = readGame(JSON.parse(JSON.stringify(one)))!
    run(one, 60)
    run(two, 60)
    expect(JSON.stringify(two)).toBe(JSON.stringify(one))
  })

  it('does not take just anything for a night', () => {
    const game = alone()
    for (const spoil of [{ towers: [{ kind: 'nope' }] }, { guests: null }, { chairs: [] }, { coins: 'lots' }, { winner: 4 }]) expect(readGame({ ...game, ...spoil })).toBeNull()
    expect(readGame(null)).toBeNull()
    const kinds: GuestKind[] = ['skater']
    expect(kinds.every((kind) => Object.hasOwn(GUESTS, kind))).toBe(true)
  })
})
