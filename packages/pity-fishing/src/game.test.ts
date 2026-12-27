import { describe, expect, it } from 'bun:test'

import { angler, HABITS } from './demo'
import { SLIP } from './fight'
import type { Fish } from './fish'
import { newGame, pityOf, refit, START_LURES, tick, worth, type Game, type GameEvent } from './game'
import { DAY, jellies, notice, quota } from './night'
import { interest, jumpWait, pityLevel, softness, sorryLine, turnsRound } from './pity'
import { seeded } from './random'
import { castTo, DEPTH, seaFor, TIP } from './sea'
import { KINDS, SPECIES, type Kind } from './species'

const SEA = seaFor(1280, 720)
const FRAME = 1 / 60

/** Hold (or not) until something happens, or for so many seconds. Returns everything that did. */
function hold(g: Game, held: boolean | ((g: Game) => boolean), seconds: number, until?: GameEvent['type']) {
  const seen: GameEvent[] = []
  for (let t = 0; t < seconds; t += FRAME) {
    const events = tick(g, FRAME, typeof held === 'function' ? held(g) : held)
    seen.push(...events)
    if (until && events.some(e => e.type === until)) break
  }
  return seen
}

const types = (events: GameEvent[]) => events.map(e => e.type)

/** A game with nobody in the sea, so nothing happens that a test did not ask for. */
function quiet(seed = 1): Game {
  const g = newGame(seed, SEA)
  empty(g)
  return g
}

/** Nobody about, and nobody on the way: every place in the sea is taken by somebody asleep far off. */
function empty(g: Game) {
  g.jellies = []
  g.fish = KINDS.flatMap(kind =>
    Array.from({ length: 12 }, (_, i): Fish => ({
      id: 1000 + i, kind, x: 5, y: DEPTH * 3, lane: DEPTH * 3, dir: 1, scale: 1, phase: 0, keen: false, wary: Infinity,
    })),
  )
}

/** Cast, sink to a depth and find this fish there. */
function hooked(kind: Kind, depth = 200, g = quiet()): Game {
  hold(g, true, 0.4)
  hold(g, false, 2, 'splash')
  g.hook.y = depth
  const x = g.hook.x - SPECIES[kind].size * 0.8
  g.fish.push({ id: 1, kind, x, y: depth, lane: depth, dir: 1, scale: 1, phase: 0, keen: false, wary: 0 })
  hold(g, false, 0.5, 'bite')
  expect(g.phase).toBe('fighting')
  return g
}

/** Pull when it is calm, let go when it is not. */
const pump = (g: Game) => g.fight?.mood === 'calm' && g.fight.tension < 0.85

describe('the cast', () => {
  it('goes further the longer it is wound, and comes down where it was aimed', () => {
    const near = quiet()
    hold(near, true, 0.2)
    hold(near, false, 2, 'splash')
    const far = quiet()
    hold(far, true, 0.8)
    const aimed = castTo(SEA, far.power)
    hold(far, false, 2, 'splash')
    expect(far.hook.x).toBeCloseTo(aimed, 3)
    expect(far.hook.x).toBeGreaterThan(near.hook.x + 50)
    expect(far.hook.x).toBeLessThan(SEA.w)
  })

  it('swings back again when it is held too long', () => {
    const g = quiet()
    hold(g, true, 1.5)
    expect(g.phase).toBe('winding')
    expect(g.power).toBeLessThan(0.6)
  })

  it('needs a fresh press, so reeling in does not cast again', () => {
    const g = quiet()
    hold(g, true, 0.3)
    hold(g, false, 1.5)
    expect(g.phase).toBe('sinking')
    hold(g, true, 4, 'up')
    hold(g, true, 1)
    expect(g.phase).toBe('ready')
    hold(g, false, 0.1)
    hold(g, true, 0.1)
    expect(g.phase).toBe('winding')
  })

  it('stays on the water on every shape of screen', () => {
    for (const [w, h] of [[320, 700], [390, 844], [768, 1024], [1280, 720], [2560, 700]]) {
      const sea = seaFor(w, h)
      expect(castTo(sea, 0)).toBeGreaterThan(TIP.x)
      expect(castTo(sea, 1)).toBeLessThan(sea.w)
      expect(castTo(sea, 1) - castTo(sea, 0)).toBeGreaterThan(60)
    }
  })
})

describe('the hook', () => {
  it('sinks when let go, comes up when held, and stops at the bottom', () => {
    const g = quiet()
    hold(g, true, 0.3)
    hold(g, false, 3)
    const deep = g.hook.y
    expect(deep).toBeGreaterThan(100)
    hold(g, true, 0.5)
    expect(g.hook.y).toBeLessThan(deep)
    hold(g, false, 14)
    expect(g.hook.y).toBeLessThanOrEqual(DEPTH)
    expect(g.phase).toBe('sinking')
  })
})

describe('the fight', () => {
  it('lands a fish that is pumped, into the bucket', () => {
    const g = hooked('koi')
    const seen = hold(g, pump, 30, 'landed')
    const landed = seen.find(e => e.type === 'landed')
    expect(landed).toMatchObject({ kind: 'koi', points: SPECIES.koi.points, gift: false })
    expect(g.score).toBe(SPECIES.koi.points)
    expect(g.tonight).toBe(g.score)
    expect(g.bucket).toEqual({ koi: 1 })
    expect(g.lures).toBe(START_LURES)
  })

  it('snaps when you hold on to a fish that runs, and costs a lure', () => {
    const g = hooked('lantern', 500)
    const seen = types(hold(g, true, 20, 'snap'))
    expect(seen).toContain('snap')
    expect(seen.indexOf('warn')).toBeLessThan(seen.indexOf('run'))
    expect(seen.indexOf('run')).toBeLessThan(seen.indexOf('snap'))
    expect(g.lures).toBe(START_LURES - 1)
    expect(pityOf(g)).toBe(1)
    // It is back in the sea, and in no mood for another hook.
    expect(g.fish.find(f => f.id === 1)?.wary).toBeGreaterThan(3)
  })

  it('never snaps a line on the smallest one, so there is always something to catch', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = hooked('tetra', 150, quiet(seed))
      expect(types(hold(g, true, 10, 'landed'))).toContain('landed')
    }
  })

  it('lets a fish slip off a loose line, which costs no lure', () => {
    const g = hooked('puffer')
    g.fight!.timer = 60
    const seen = hold(g, false, 0.6 + SLIP + 0.3, 'slip')
    expect(types(seen)).toContain('slip')
    expect(g.lures).toBe(START_LURES)
    expect(g.streak).toBe(0)
    expect(g.phase).toBe('sinking')
  })

  it('pays more for each one in a row, up to double', () => {
    expect(worth('koi', 0)).toBe(170)
    expect(worth('koi', 5)).toBeGreaterThan(worth('koi', 1))
    expect(worth('koi', 10)).toBe(340)
    expect(worth('koi', 99)).toBe(340)
  })

  it('is jolted by a jellyfish, but never snapped by one alone', () => {
    const g = hooked('koi')
    g.fight!.tension = 0.95
    g.jellies = [{ x: g.hook.x, y: g.hook.y, lane: g.hook.y, dir: 1, phase: 0, spent: 0 }]
    const seen = types(tick(g, FRAME, false))
    expect(seen).toContain('sting')
    expect(seen).not.toContain('snap')
  })
})

describe('the night', () => {
  it('goes on to the next one with enough in the bucket', () => {
    const g = quiet()
    g.tonight = quota(1)
    const seen = hold(g, false, DAY + 5, 'night')
    expect(types(seen)).toContain('cleared')
    expect(g).toMatchObject({ night: 2, tonight: 0, lures: START_LURES, day: DAY })
  })

  it('costs a lure without, and leaves what there was in the bucket', () => {
    const g = quiet()
    g.tonight = 100
    const seen = hold(g, false, DAY + 5, 'night')
    expect(seen.find(e => e.type === 'short')).toMatchObject({ missing: quota(1) - 100, lures: START_LURES - 1 })
    expect(g).toMatchObject({ night: 1, tonight: 100 })
    expect(pityOf(g)).toBe(1)
  })

  it('waits for a fish that is on the line at sunset, and counts it', () => {
    const g = hooked('koi', 300)
    g.day = 0.2
    g.tonight = quota(1) - 10
    const seen = types(hold(g, pump, 40, 'cleared'))
    expect(seen).toContain('late')
    expect(seen.indexOf('landed')).toBeLessThan(seen.indexOf('cleared'))
  })

  it('is over when the lures are, and stays over', () => {
    const g = quiet()
    const seen = types(hold(g, false, (DAY + 5) * START_LURES, 'over'))
    expect(seen.filter(type => type === 'short')).toHaveLength(START_LURES)
    expect(seen.at(-1)).toBe('over')
    expect(hold(g, true, 5)).toEqual([])
  })

  it('gets harder: more to catch, less notice, more jellyfish', () => {
    for (let night = 1; night < 12; night++) {
      expect(quota(night + 1)).toBeGreaterThan(quota(night))
      expect(notice(night + 1)).toBeLessThanOrEqual(notice(night))
      expect(jellies(night + 1)).toBeGreaterThanOrEqual(jellies(night))
    }
    expect(notice(99)).toBeGreaterThan(0.25)
  })
})

describe('pity', () => {
  it('grows with what got away, and stops at three', () => {
    expect([0, 0.5, 1, 2.5, 3, 50].map(pityLevel)).toEqual([0, 0, 1, 2, 3, 3])
    expect(new Set([1, 2, 3].map(sorryLine)).size).toBe(3)
  })

  it('makes them pull softer, then come over, then jump', () => {
    expect(softness(1, 1)).toBeLessThan(softness(0, 1))
    expect(interest(1, 1)).toBe(1)
    expect(interest(2, 1)).toBeGreaterThan(1)
    expect(turnsRound(1, 1)).toBe(false)
    expect(turnsRound(2, 1)).toBe(true)
    expect(jumpWait(2, 1, 0.5)).toBeNull()
    expect(jumpWait(3, 1, 0.5)).toBeGreaterThan(5)
  })

  it('has worn off by the tenth night', () => {
    expect(softness(3, 10)).toBe(1)
    expect(interest(3, 10)).toBe(1)
    expect(jumpWait(3, 10, 0.5)).toBeNull()
  })

  it('puts a fish in the bucket of somebody who has lost three', () => {
    const g = quiet()
    g.sorrow = 3
    const landed = hold(g, false, 40, 'landed').find(e => e.type === 'landed')
    expect(landed).toMatchObject({ gift: true })
    expect(g.score).toBeGreaterThan(0)
    expect(g.streak).toBe(0)
  })
})

describe('a whole game', () => {
  const play = (seed: number, habits: keyof typeof HABITS) => {
    const g = newGame(seed, SEA)
    const hand = angler(HABITS[habits], seeded(seed))
    const log: GameEvent[] = []
    for (let t = 0; t < 1800 && g.phase !== 'over'; t += 1 / 30) {
      log.push(...tick(g, 1 / 30, hand(g, 1 / 30)))
      expect(Number.isFinite(g.hook.x + g.hook.y + g.score)).toBe(true)
    }
    return { g, log }
  }

  it('plays the same twice from the same seed', () => {
    const one = play(7, 'sleepy')
    const two = play(7, 'sleepy')
    expect(two.log).toEqual(one.log)
    expect(play(8, 'sleepy').log).not.toEqual(one.log)
  })

  it('ends, and pays better hands better', () => {
    const mean = (habits: keyof typeof HABITS) => {
      const games = [1, 2, 3, 4].map(seed => play(seed, habits).g)
      for (const g of games) expect(g.phase).toBe('over')
      return games.reduce((sum, g) => sum + g.score, 0) / games.length
    }
    expect(mean('fair')).toBeGreaterThan(mean('sleepy') * 2)
  })

  it('gives nothing to somebody who only ever holds the button', () => {
    const g = newGame(3, SEA)
    hold(g, true, (DAY + 5) * START_LURES + 5, 'over')
    expect(g.score).toBe(0)
    expect(g.phase).toBe('over')
  })
})

it('keeps everybody in the sea when the screen changes shape', () => {
  const g = newGame(1, SEA)
  const phone = seaFor(390, 844)
  refit(g, phone)
  expect(g.fish.every(f => f.x <= phone.w)).toBe(true)
})
