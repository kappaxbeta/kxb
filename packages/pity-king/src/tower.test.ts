import { describe, expect, test } from 'bun:test'
import { autopilot } from './autopilot'
import { generateRound, generateTower } from './generate'
import { GIMME_AT, mercy } from './pity'
import { newSession, tick, type Session } from './session'
import { GIRDERS, HALF, KING_X, ledgeOf, spans } from './tower'

/**
 * The promises a tower makes: a seed is a tower, every storey has a ladder
 * you can stand at both ends of, an empty tower can be climbed by a climber
 * that only walks and climbs, rings thrown at it are mostly survivable, and
 * pity means a tower always ends.
 */

const SEEDS = Array.from({ length: 60 }, (_, index) => index * 7919 + 13)
const DT = 1 / 60

/** Run until the predicate holds or the seconds run out; the number of ticks it took, or -1. */
function runUntil(session: Session, seconds: number, done: (session: Session) => boolean, quiet = false): number {
  for (let frame = 0; frame < seconds / DT; frame += 1) {
    if (quiet) session.throwIn = Infinity
    tick(session, autopilot(session), DT)
    if (done(session)) return frame
  }
  return -1
}

describe('generated towers', () => {
  test('a seed is a tower', () => {
    expect(JSON.stringify(generateRound(4242))).toBe(JSON.stringify(generateRound(4242)))
    expect(JSON.stringify(generateRound(4242))).not.toBe(JSON.stringify(generateRound(4243)))
  })

  test('every storey has a ladder, standing on both of the girders it joins', () => {
    for (const seed of SEEDS) {
      for (const tower of generateRound(seed)) {
        for (let k = 0; k < tower.girders.length - 1; k += 1) {
          const up = tower.ladders.filter((ladder) => ladder.from === k)
          expect(up.length).toBeGreaterThan(0)
          for (const ladder of up) {
            expect(spans(tower.girders[k], ladder.x)).toBe(true)
            expect(spans(tower.girders[k + 1], ladder.x)).toBe(true)
            expect(ladder.top - ladder.bottom).toBeGreaterThan(2)
            expect(Math.abs(ladder.x)).toBeLessThan(HALF - 0.8)
          }
        }
        // Nothing climbs out of the king's lap.
        for (const ladder of tower.ladders.filter((one) => one.to === GIRDERS - 1)) {
          expect(ladder.x).toBeGreaterThan(KING_X + 1.5)
        }
        expect(spans(ledgeOf(tower), tower.crown.x)).toBe(true)
      }
    }
  })

  test('a ladder never stands straight on top of the one below it', () => {
    for (const seed of SEEDS) {
      for (let index = 0; index < 3; index += 1) {
        const tower = generateTower(seed, index)
        for (const ladder of tower.ladders) {
          for (const below of tower.ladders.filter((one) => one.to === ladder.from)) {
            expect(Math.abs(below.x - ladder.x)).toBeGreaterThanOrEqual(1.4)
          }
        }
      }
    }
  })
})

describe('climbing', () => {
  test('with nothing thrown, every tower is climbed to the crown', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const session = newSession(seed)
      for (let tower = 0; tower < 3; tower += 1) {
        expect(runUntil(session, 90, (s) => s.phase === 'clear', true)).toBeGreaterThan(0)
        expect(session.falls).toBe(0)
        runUntil(session, 5, (s) => s.phase !== 'clear', true)
      }
      expect(session.phase).toBe('done')
      expect(session.card.map((row) => row.name)).toEqual(['LONG LIVE YOU', 'LONG LIVE YOU', 'LONG LIVE YOU'])
    }
  })

  test('walking off the end of a girder is a fall; pity softens it', () => {
    expect(mercy(0, 0).fallLimit).toBeLessThan(3.1)
    expect(mercy(0, 3).fallLimit).toBeGreaterThan(3.1)
  })
})

describe('pity', () => {
  test('the king goes easier with every fall', () => {
    for (let falls = 1; falls < GIMME_AT; falls += 1) {
      const before = mercy(2, falls - 1)
      const after = mercy(2, falls)
      expect(after.ringSpeed).toBeLessThan(before.ringSpeed)
      expect(after.throwEvery).toBeGreaterThan(before.throwEvery)
      expect(after.ladderChance).toBeLessThanOrEqual(before.ladderChance)
    }
  })

  test('with rings flying, every round still ends', () => {
    for (const seed of SEEDS.slice(0, 12)) {
      const session = newSession(seed)
      expect(runUntil(session, 60 * 12, (s) => s.phase === 'done')).toBeGreaterThan(0)
      expect(session.card).toHaveLength(3)
      for (const row of session.card) {
        expect(row.falls).toBeLessThanOrEqual(GIMME_AT)
        if (row.name === 'ABDICATED') expect(row.falls).toBe(GIMME_AT)
      }
    }
  })
})
