import { describe, expect, test } from 'bun:test'

import { pilot } from './demo'
import { distance, fieldFor, gap, wrap } from './field'
import { newGame, pityOf, refit, START_LIVES, tick, type Game, type GameEvent } from './game'
import { pityLevel, rockPace, sorryLine } from './pity'
import { seeded } from './random'
import { breakRock, CLEAR_START, cutRock, driftRocks, newWave, rocksIn } from './rocks'
import { IDLE, type Controls } from './ship'

const FIELD = fieldFor(1280, 720)
const FRAME = 1 / 60

const run = (seed: number, seconds: number, steer: (g: Game, clock: number) => Controls = pilot, frame = FRAME) => {
  const g = newGame(seed, FIELD)
  const events: GameEvent[] = []
  for (let clock = 0; clock < seconds && g.phase !== 'over'; clock += frame) events.push(...tick(g, frame, steer(g, clock)))
  return { g, events }
}

/** A game with the sky empty but for what a test puts in it. */
const quiet = () => {
  const g = newGame(1, FIELD)
  g.saucerWait = 1e9
  // Far enough away to keep the wave open without joining in.
  const rock = cutRock(seeded(4), 999, 3, { x: 0, y: 0 }, 0, 1)
  g.rocks = [{ ...rock, vx: 0, vy: 0 }]
  return g
}

describe('field', () => {
  test('is as roomy on a phone as on a monitor, and the shape of the screen', () => {
    for (const [w, h] of [[390, 844], [1280, 720], [2560, 1080]]) {
      const f = fieldFor(w, h)
      expect(f.w * f.h).toBeCloseTo(86_400, 3)
      expect(f.w / f.h).toBeCloseTo(w / h, 5)
    }
  })
  test('measures the short way round', () => {
    expect(wrap(-1, 100)).toBe(99)
    expect(gap(95, 5, 100)).toBe(10)
    expect(gap(5, 95, 100)).toBe(-10)
    expect(distance({ w: 100, h: 100 }, { x: 1, y: 1 }, { x: 99, y: 99 })).toBeCloseTo(Math.hypot(2, 2))
  })
})

describe('rocks', () => {
  test('a wave never starts on top of the ship', () => {
    for (let seed = 0; seed < 50; seed++) {
      const g = newGame(seed, fieldFor(390, 844))
      expect(g.rocks.length).toBe(rocksIn(1))
      for (const r of g.rocks) expect(distance(g.field, r, g.ship)).toBeGreaterThanOrEqual(CLEAR_START)
    }
  })
  test('break in two, twice, and then are gone', () => {
    let id = 0
    const next = () => ++id
    const [big] = newWave(seeded(2), FIELD, 1, { x: 0, y: 0 }, next)
    const mid = breakRock(seeded(3), big, 1, next)
    expect(mid.map(r => r.size)).toEqual([2, 2])
    const small = breakRock(seeded(3), mid[0], 1, next)
    expect(small.map(r => r.size)).toEqual([1, 1])
    expect(breakRock(seeded(3), small[0], 1, next)).toEqual([])
  })
  test('come back round the other side', () => {
    const r = cutRock(seeded(1), 1, 3, { x: FIELD.w - 0.01, y: 10 }, 0, 1)
    driftRocks([r], FIELD, null, 0, 1, 0.5)
    expect(r.x).toBeGreaterThan(0)
    expect(r.x).toBeLessThan(30)
  })
})

describe('flying and shooting', () => {
  test('the ship keeps going after the engine stops, and wraps', () => {
    const g = quiet()
    for (let i = 0; i < 60; i++) tick(g, FRAME, { ...IDLE, heading: 0, thrust: 1 })
    const { vx } = g.ship
    expect(vx).toBeGreaterThan(80)
    tick(g, FRAME, IDLE)
    expect(g.ship.vx).toBeGreaterThan(vx * 0.98)
    g.ship.x = FIELD.w - 0.5
    tick(g, FRAME, IDLE)
    expect(g.ship.x).toBeLessThan(10)
  })
  test('a shot breaks the rock it meets and pays for it', () => {
    const g = quiet()
    const rock = { ...g.rocks[0], x: g.ship.x, y: g.ship.y - 60, id: 5 }
    g.rocks.push(rock)
    const events: GameEvent[] = []
    for (let i = 0; i < 30; i++) events.push(...tick(g, FRAME, { ...IDLE, fire: i === 0 }))
    expect(events.filter(e => e.type === 'break').length).toBe(1)
    expect(g.score).toBe(20)
    expect(g.rocks.filter(r => r.size === 2).length).toBe(2)
  })
  test('a slow frame does not let a shot hop over a small rock', () => {
    const g = quiet()
    g.rocks.push({ ...cutRock(seeded(1), 7, 1, { x: g.ship.x, y: g.ship.y - 70 }, 0, 1), vx: 0, vy: 0 })
    for (let i = 0; i < 10; i++) tick(g, 1 / 20, { ...IDLE, fire: i === 0 })
    expect(g.score).toBe(100)
  })
  test('a warp moves the ship once, stops it, and then has to recharge', () => {
    const g = quiet()
    g.ship.vx = 50
    const events = tick(g, 1 / 20, { ...IDLE, warp: true })
    expect(events.filter(e => e.type === 'warp').length).toBe(1)
    expect(g.ship.vx).toBe(0)
    expect(tick(g, FRAME, { ...IDLE, warp: true }).some(e => e.type === 'warp')).toBe(false)
  })
})

describe('pity', () => {
  test('grows with each lost ship and stops at three', () => {
    expect([0, 1, 2, 3, 7].map(pityLevel)).toEqual([0, 1, 2, 3, 3])
    expect(rockPace(3)).toBeLessThan(rockPace(0))
    expect(sorryLine(0)).toBe('')
    expect(sorryLine(3)).toContain('bubble')
  })
  test('at two, a rock coming straight at you goes round at the speed it came', () => {
    const closest = (pity: number, wave = 1) => {
      const ship = { x: 200, y: 110 }
      const rock = cutRock(seeded(1), 1, 3, { x: 80, y: 112 }, 0, 1)
      const speed = Math.hypot(rock.vx, rock.vy)
      let near = Infinity
      for (let i = 0; i < 60 * 9; i++) {
        driftRocks([rock], FIELD, ship, pity, wave, FRAME)
        near = Math.min(near, distance(FIELD, ship, rock))
      }
      expect(Math.hypot(rock.vx, rock.vy)).toBeCloseTo(speed, 6)
      return near
    }
    expect(closest(0)).toBeLessThan(5)
    expect(closest(2)).toBeGreaterThan(26)
    // Patience wears thin: by the ninth wave nobody is going round anybody.
    expect(closest(2, 9)).toBeLessThan(5)
  })
  test('at three, the bubble takes one hit and the ship lives', () => {
    const g = quiet()
    g.deaths = 3
    g.ship.bubble = true
    g.rocks.push({ ...g.rocks[0], id: 8, x: g.ship.x + 5, y: g.ship.y })
    const events = tick(g, FRAME, IDLE)
    expect(events.some(e => e.type === 'pop')).toBe(true)
    expect(g.lives).toBe(START_LIVES)
    expect(g.ship.bubble).toBe(false)
    expect(g.ship.safe).toBeGreaterThan(0)
  })
})

describe('a whole game', () => {
  test('the demo pilot scores, and the same seed plays the same game', () => {
    const a = run(42, 240)
    const b = run(42, 240)
    expect(a.g.score).toBeGreaterThan(300)
    expect(a.g.score).toBe(b.g.score)
    expect(a.events.length).toBe(b.events.length)
  })
  test('a player who never moves loses every ship, and the rocks get kinder each time', () => {
    const { g, events } = run(7, 3600, () => IDLE)
    expect(g.phase).toBe('over')
    const lost = events.flatMap(e => (e.type === 'lost' ? [e.pity] : []))
    expect(lost).toEqual([1, 2, 3])
    expect(events.at(-1)?.type).toBe('over')
  })
  test('being pitied is not being immortal: a pilot that never dodges still loses', () => {
    for (const seed of [1, 2, 3, 4]) expect(run(seed, 1800).g.phase).toBe('over')
  })
  test('clearing a wave brings a bigger one', () => {
    const g = newGame(5, FIELD)
    g.rocks = []
    g.saucerWait = 1e9
    expect(tick(g, FRAME, IDLE).some(e => e.type === 'cleared')).toBe(true)
    const later: GameEvent[] = []
    for (let i = 0; i < 60 * 3; i++) later.push(...tick(g, FRAME, IDLE))
    expect(later.some(e => e.type === 'wave' && e.wave === 2)).toBe(true)
    expect(g.rocks.length).toBe(rocksIn(2))
  })
  test('a spare ship at six thousand points, and the next one costs more', () => {
    const g = quiet()
    g.score = 5990
    g.rocks.push({ ...g.rocks[0], id: 5, x: g.ship.x, y: g.ship.y - 60 })
    const events: GameEvent[] = []
    for (let i = 0; i < 30; i++) events.push(...tick(g, FRAME, { ...IDLE, fire: i === 0 }))
    expect(events.some(e => e.type === 'spare')).toBe(true)
    expect(g.lives).toBe(START_LIVES + 1)
    expect(g.nextSpare).toBe(18_000)
  })
  test('turning a phone keeps everything on the sheet', () => {
    const { g } = run(3, 20)
    const pity = pityOf(g)
    refit(g, fieldFor(720, 1280))
    for (const r of g.rocks) {
      expect(r.x).toBeLessThanOrEqual(g.field.w)
      expect(r.y).toBeLessThanOrEqual(g.field.h)
    }
    expect(pityOf(g)).toBe(pity)
  })
})
