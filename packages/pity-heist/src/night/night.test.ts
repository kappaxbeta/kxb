import { describe, expect, test } from 'bun:test'
import { at, codeOf, DAWN, FAR, fieldTo, FLOOR, growNight, LOOT, roomOf, seedOf } from './index'

const some = Array.from({ length: 60 }, (_, index) => index * 7919 + 3)

describe('a night', () => {
  test('is the same night every time it is grown', () => {
    for (const seed of some.slice(0, 8)) {
      const first = JSON.stringify(growNight(seed))
      growNight(seed + 1)
      expect(JSON.stringify(growNight(seed))).toBe(first)
    }
  })

  test('is a different one for a different code', () => {
    expect(new Set(some.map((seed) => JSON.stringify(growNight(seed).loot))).size).toBeGreaterThan(55)
    expect(new Set(some.map((seed) => JSON.stringify(growNight(seed).rounds))).size).toBe(some.length)
    expect(new Set(some.map((seed) => growNight(seed).plan.tiles.join(''))).size).toBe(some.length)
  })

  test('can be done unseen, with time to spare, every time', () => {
    for (const seed of some) {
      const night = growNight(seed)
      expect(night.proven).toBeLessThan(DAWN * 0.8)
      expect(night.loot.reduce((sum, piece) => sum + LOOT[piece.kind].worth, 0)).toBeGreaterThan(night.need)
    }
  })

  test('has loot and rounds on the floor, reachable, and none of them in the hall', () => {
    for (const seed of some) {
      const { plan, loot, rounds } = growNight(seed)
      const home = fieldTo(plan, { x: plan.mat.x, y: plan.mat.y })
      for (const spot of [...loot, ...rounds.flatMap((round) => round.path)]) {
        expect(plan.tiles[at(spot.x, spot.y)]).toBe(FLOOR)
        expect(home[at(spot.x, spot.y)]).toBeLessThan(FAR)
        expect(roomOf(spot.x, spot.y) === plan.entrance && plan.doorAt[at(spot.x, spot.y)] < 0).toBe(false)
      }
      expect(plan.doors.some((door) => door.locked)).toBe(true)
    }
  })

  test('has a code that can be read out', () => {
    for (const seed of some) expect(seedOf(codeOf(seed))).toBe(seed)
  })
})
