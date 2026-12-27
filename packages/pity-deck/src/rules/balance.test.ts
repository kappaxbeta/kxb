import { describe, expect, it } from 'bun:test'
import { liesDownFor, playOut, type Habits } from './bot'
import { begin } from './run'

/**
 * Whether losing is worth it, asked of a few hundred simulated runs.
 *
 * The margins are wide on purpose. These are here to catch a change that turns
 * the game into another game - one where pity does not matter, or one where
 * lying down is always right - and not to pin a win rate to the percent.
 */
const RUNS = 200

function wins(habits: Habits, keepsakes: string[] = []): number {
  let won = 0
  for (let i = 0; i < RUNS; i++) if (playOut(begin(i * 7919 + 1, keepsakes), habits).stage.at === 'champion') won++
  return won / RUNS
}

describe('losing', () => {
  const honest = wins({})

  it('is what makes the game winnable: the pity cards decide it', () => {
    expect(honest).toBeGreaterThan(0.3)
    expect(honest).toBeLessThan(0.75)
    expect(wins({ takes: () => null })).toBeLessThan(0.1)
  })

  it('on purpose, at the right moment, beats never doing it', () => {
    expect(wins({ lieDown: liesDownFor('heartbroken', 3) })).toBeGreaterThan(honest)
  })

  it('on purpose, at every chance, is worse than playing honestly', () => {
    expect(wins({ lieDown: liesDownFor('sorry') })).toBeLessThan(honest)
  })

  it('a whole run makes the next one easier', () => {
    expect(wins({}, ['group-hug', 'broken-heart', 'charity-match'])).toBeGreaterThan(honest)
  })
})
