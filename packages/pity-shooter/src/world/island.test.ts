import { describe, expect, test } from 'bun:test'
import {
  castIsland,
  clearBetween,
  findWay,
  growIsland,
  heightAt,
  LANDS,
  RIM,
  seedFromCode,
  steepness,
  islandCode,
  TOO_STEEP,
} from './index'
import { crowded } from './cover'

/** Forty islands, one after another: a generator is only as good as its worst seed. */
const SEEDS = Array.from({ length: 40 }, (_, index) => (index * 1234577 + 31) % 36 ** 5)
const islands = SEEDS.map(growIsland)

describe('an island', () => {
  test('is the same island every time it is grown', () => {
    for (const seed of SEEDS.slice(0, 6)) {
      const a = growIsland(seed)
      const b = growIsland(seed)
      expect(a.ground.heights).toEqual(b.ground.heights)
      expect({ covers: a.covers, stands: a.stands, spawns: a.spawns, pads: a.pads }).toEqual({
        covers: b.covers,
        stands: b.stands,
        spawns: b.spawns,
        pads: b.pads,
      })
    }
  })

  test('goes through its code and back', () => {
    for (const seed of SEEDS) expect(seedFromCode(islandCode(seed))).toBe(seed)
  })

  test('comes in every kind of land', () => {
    expect(new Set(islands.map((island) => island.land)).size).toBe(LANDS.length)
  })

  test('has hills worth hiding behind, and no mountains', () => {
    for (const { ground, code, land } of islands) {
      const tall = ground.high - ground.low
      expect(tall, `${code} ${land}`).toBeGreaterThan(3)
      expect(tall, `${code} ${land}`).toBeLessThan(22)
    }
  })

  test('puts every arrival, pickup and pad somewhere feet can stand', () => {
    for (const island of islands) {
      for (const spot of [...island.spawns, ...island.stands, ...island.pads]) {
        expect(Math.hypot(spot.x, spot.z), island.code).toBeLessThan(RIM)
        expect(spot.y).toBeCloseTo(heightAt(island.ground, spot.x, spot.z), 5)
        expect(steepness(island.ground, spot.x, spot.z), island.code).toBeLessThan(TOO_STEEP)
        expect(crowded(island.covers, spot.x, spot.z, 0.45), island.code).toBe(false)
      }
    }
  })

  test('can be walked from any arrival to every pickup', () => {
    for (const island of islands) {
      for (const stand of island.stands) {
        expect(findWay(island.nav, island.spawns[0], stand).length, `${island.code} ${stand.kind}`).toBeGreaterThan(0)
      }
      for (const spawn of island.spawns) {
        expect(findWay(island.nav, spawn, island.stands[0]).length, island.code).toBeGreaterThan(0)
      }
    }
  })

  test('grows quickly enough to do between two matches', () => {
    const started = performance.now()
    for (let index = 0; index < 5; index += 1) growIsland(9000 + index)
    expect((performance.now() - started) / 5).toBeLessThan(200)
  })
})

describe('a line across it', () => {
  test('stops where the ground is', () => {
    for (const island of islands.slice(0, 12)) {
      const spot = island.spawns[0]
      const down = castIsland(island, { x: spot.x, y: spot.y + 10, z: spot.z }, { x: 0, y: -1, z: 0 }, 50)
      expect(down).toBeCloseTo(10, 1)
      expect(castIsland(island, { x: spot.x, y: spot.y + 10, z: spot.z }, { x: 0, y: 1, z: 0 }, 50)).toBe(50)
    }
  })

  test('is blocked by a crystal and not by the air beside it', () => {
    const island = islands[0]
    const cover = island.covers.find((one) => one.kind === 'crystal')!
    const y = cover.y + 1.5 + 20
    const tall = { ...island, covers: [{ ...cover, h: 40 }] }
    const a = { x: cover.x - 4, y, z: cover.z }
    expect(clearBetween(tall, a, { x: cover.x + 4, y, z: cover.z })).toBe(false)
    expect(clearBetween(tall, a, { x: cover.x - 4, y, z: cover.z + 5 })).toBe(true)
  })
})
