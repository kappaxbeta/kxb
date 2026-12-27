import { describe, expect, test } from 'bun:test'

import { pilot } from './demo'
import { FIELD_W, SHIELD_H, SHIELD_W, SHIP_Y } from './field'
import { TOTAL, alienBox, newFormation, step } from './formation'
import { IDLE, newGame, pityOf, tick, type GameEvent } from './game'
import { pityLevel, sorryLine } from './pity'
import { seeded } from './random'
import { hitShield, newShields, splat } from './shields'
import { ALIEN, KINDS, PRISM, SHIP } from './sprites'

const run = (seed: number, seconds: number, steer = pilot) => {
  const g = newGame(seed)
  const events: GameEvent[] = []
  let clock = 0
  for (let i = 0; i < seconds * 60 && g.phase !== 'over'; i++) {
    clock += 1 / 60
    events.push(...tick(g, 1 / 60, steer(g, clock)))
  }
  return { g, events }
}

describe('sprites', () => {
  test('every row of every picture is the same width', () => {
    const all = [...KINDS.flatMap(k => ALIEN[k]), PRISM, SHIP]
    for (const art of all) for (const row of art) expect(row.length).toBe(art[0].length)
  })
  test('both poses of an alien are the same size', () => {
    for (const k of KINDS) {
      expect(ALIEN[k][0].length).toBe(ALIEN[k][1].length)
      expect(ALIEN[k][0][0].length).toBe(ALIEN[k][1][0].length)
    }
  })
})

describe('formation', () => {
  test('starts whole and inside the walls', () => {
    const f = newFormation(1)
    expect(f.aliens.length).toBe(TOTAL)
    for (const a of f.aliens) {
      const b = alienBox(f, a)
      expect(b.x).toBeGreaterThan(0)
      expect(b.x + b.w).toBeLessThan(FIELD_W)
    }
  })
  test('marches to a wall, drops and turns', () => {
    const f = newFormation(1)
    const y = f.y
    let downs = 0
    for (let i = 0; i < 200 && downs === 0; i++) if (step(f)) downs++
    expect(f.y).toBeGreaterThan(y)
    expect(f.dir).toBe(-1)
  })
})

describe('shields', () => {
  test('a shot from below meets the bottom of a shield first, and leaves a hole', () => {
    const [s] = newShields()
    const x = s.x + SHIELD_W / 2
    const hit = hitShield([s], x, SHIP_Y, s.y - 10)
    expect(hit).not.toBeNull()
    expect(hit!.y).toBe(s.y + SHIELD_H - 1)
    const before = s.cells.reduce((n, c) => n + c, 0)
    splat(s, hit!.x, hit!.y, seeded(3))
    expect(s.cells.reduce((n, c) => n + c, 0)).toBeLessThan(before)
  })
})

describe('pity', () => {
  test('grows with each lost ship and stops at three', () => {
    expect([0, 1, 2, 3, 7].map(pityLevel)).toEqual([0, 1, 2, 3, 3])
    expect(sorryLine(0)).toBe('')
    expect(sorryLine(3)).toContain('bubble')
  })

  test('a player who never moves loses every ship, and the invaders get kinder each time', () => {
    const { g, events } = run(7, 600, () => IDLE)
    expect(g.phase).toBe('over')
    const lost = events.filter(e => e.type === 'lost')
    expect(lost.length).toBe(3)
    expect(lost.map(e => (e.type === 'lost' ? e.pity : -1))).toEqual([1, 2, 3])
    expect(events.at(-1)?.type).toBe('over')
  })

  test('landing costs a ship and sends the block back up', () => {
    const g = newGame(1)
    // Nobody shoots, and bombs are kept off, so the only way to lose is to be landed on.
    let landed = false
    for (let i = 0; i < 60 * 400 && !landed; i++) {
      g.bombs = []
      g.bombWait = 99
      for (const e of tick(g, 1 / 60, IDLE)) if (e.type === 'lost') landed = e.landed
    }
    expect(landed).toBe(true)
    expect(g.lives).toBe(2)
    expect(g.formation.y).toBe(newFormation(1).y)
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

  test('clearing a wave brings the next one, lower and whole', () => {
    const g = newGame(5)
    for (const a of g.formation.aliens) a.alive = false
    const first = tick(g, 1 / 60, IDLE)
    expect(first.some(e => e.type === 'cleared')).toBe(true)
    const later: GameEvent[] = []
    for (let i = 0; i < 60 * 3; i++) later.push(...tick(g, 1 / 60, IDLE))
    expect(later.some(e => e.type === 'wave' && e.wave === 2)).toBe(true)
    expect(g.formation.y).toBeGreaterThan(newFormation(1).y)
    expect(g.formation.aliens.every(a => a.alive)).toBe(true)
  })

  test('pity two fires three shots, pity three starts with a bubble', () => {
    const g = newGame(9)
    g.deaths = 2
    const out = tick(g, 1 / 60, { ...IDLE, fire: true })
    expect(out.find(e => e.type === 'fire')).toMatchObject({ spread: true })
    expect(g.shots.length).toBe(3)
    g.deaths = 3
    expect(pityOf(g)).toBe(3)
  })
})
