import { describe, expect, it } from 'bun:test'
import { LAST_ROOM } from './rooms'
import { evening, type Hand } from './bot'

/**
 * Whether the ghosts are worth dying for, asked of a clumsy player who thinks
 * one step ahead. The margins are wide: this is here to catch a change that
 * makes it another game, not to pin a number.
 *
 * `scripts/tries.ts` prints the whole curve.
 */
const TRIES = 10
const dice = (seed: number) => () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296)
const evenings = (keep: boolean) =>
  Array.from({ length: 6 }, (_, one) => evening(one * 104729 + 1, { clumsy: 0.35, deep: 1, random: dice(one * 31 + 7) } satisfies Hand, TRIES, keep))
const outs = (all: ReturnType<typeof evenings>) => all.filter((runs) => runs.at(-1)?.stage.at === 'out')
const furthest = (all: ReturnType<typeof evenings>) => all.reduce((sum, runs) => sum + Math.max(...runs.map((run) => run.room)), 0) / all.length

describe('dying', () => {
  const kept = evenings(true)
  const alone = evenings(false)

  it('is what gets you out: with your ghosts you make it, without them you do not', () => {
    expect(outs(kept).length).toBeGreaterThanOrEqual(4)
    expect(outs(alone).length).toBeLessThanOrEqual(1)
    expect(furthest(kept)).toBeGreaterThan(furthest(alone) + 2)
  }, 60000)

  it('takes a few goes: nobody clumsy walks out on the first', () => {
    const goes = outs(kept).map((runs) => runs.length)
    expect(goes.reduce((a, b) => a + b, 0) / goes.length).toBeGreaterThan(3)
  }, 60000)

  it('comes in more than one kind, so the ghosts are not all the same', () => {
    const habits = new Set(kept.flat().flatMap((run) => (run.stage.at === 'dead' ? [run.stage.soul.habit] : [])))
    expect(habits.size).toBeGreaterThanOrEqual(3)
    expect(Math.max(...kept.flat().map((run) => run.room))).toBe(LAST_ROOM)
  }, 60000)
})
