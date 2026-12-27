import { describe, expect, test } from 'bun:test'
import { autopilot } from './autopilot'
import { newGame, tick, type GameEvent } from './game'
import { mercyFor } from './pity'

/**
 * Playing it without a screen: the autopilot that runs behind the cover has to
 * be able to pick a maze clean, glitches and all, or the cover is a lie - and
 * the pity has to make each catch kinder than the last.
 */
const FRAME = 1 / 60

function run(seed: number, seconds: number, demo = true) {
  const game = newGame(seed, demo)
  const seen: GameEvent[] = []
  for (let t = 0; t < seconds; t += FRAME) seen.push(...tick(game, FRAME, null, autopilot))
  return { game, seen }
}

describe('a run', () => {
  test('the demo picks mazes clean', () => {
    let clears = 0
    for (const seed of [42, 7, 1234567, 99999, 31337]) clears += run(seed, 240).game.cleared
    expect(clears).toBeGreaterThanOrEqual(3)
  })

  test('a real run ends, and every catch on the way buys pity', () => {
    let over = 0
    for (const seed of [42, 7, 1234567, 99999, 31337, 5, 6, 8]) {
      const { game, seen } = run(seed, 600, false)
      const pity = seen.filter((e) => e.type === 'pity')
      const catches = seen.filter((e) => e.type === 'caught')
      expect(pity.length).toBeLessThanOrEqual(catches.length)
      if (game.phase === 'over') {
        over += 1
        expect(game.lives).toBe(0)
      }
      expect(game.score).toBeGreaterThan(0)
    }
    expect(over).toBeGreaterThan(0)
  })

  test('the glitches get kinder, never meaner', () => {
    for (let c = 1; c < 6; c += 1) {
      expect(mercyFor(c).glitchSpeed).toBeLessThanOrEqual(mercyFor(c - 1).glitchSpeed)
      expect(mercyFor(c).magnet).toBeGreaterThanOrEqual(mercyFor(c - 1).magnet)
    }
    expect(mercyFor(3).shy).toBe(true)
  })
})
