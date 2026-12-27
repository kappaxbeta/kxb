import { describe, expect, it } from 'bun:test'
import { BEAST_KINDS } from './beasts'
import { join, MOST_GHOSTS, restOf } from './ghosts'
import { HABIT_BY, HABIT_FACTS, HABITS, type Habit } from './habits'
import { act, begin, soulsOf } from './run'
import type { Beast, Ghost, Run, Soul } from './state'
import { awake, beast, ghost, roomWith } from './testing'

const WAIT = { do: 'wait' } as const
const soul = (no: number, habit: Habit = 'hugger'): Soul => ({ no, habit, room: 0 })

/** One turn with this ghost in the room, in a world where it was paying attention. */
function favour(you: { x: number; y: number }, who: Beast[], helper: Ghost, tweak: (run: Run) => Run = (run) => run) {
  const run = awake(tweak(roomWith(you, who, [helper])), (one) => act(one, WAIT).out.some((what) => what.type === 'favour' || (what.type === 'saved' && what.by === -1)))
  return act(run, WAIT)
}

describe('who a ghost is', () => {
  it('is decided by what got you, and everything down there leaves its own kind', () => {
    const habits = BEAST_KINDS.map((kind) => HABIT_BY[kind])
    expect(new Set(habits).size).toBe(BEAST_KINDS.length)
    expect(new Set([...habits, HABIT_BY.self])).toEqual(new Set(HABITS))
  })

  it('is left behind by a death, with the try and the room on it', () => {
    const lit = beast('cube', 3, 3, { do: 'strike', tiles: [{ x: 3, y: 4 }] })
    const run = roomWith({ x: 3, y: 4 }, [lit])
    run.you.hp = 1
    run.no = 4
    run.room = 5
    const { stage } = act(run, WAIT).run
    expect(stage).toEqual({ at: 'dead', by: 'cube', soul: { no: 4, habit: 'hugger', room: 5 } })
  })

  it('stays to nine: the oldest moves on', () => {
    let souls: Soul[] = []
    for (let no = 1; no <= 12; no++) souls = join(souls, soul(no))
    expect(souls).toHaveLength(MOST_GHOSTS)
    expect(souls[0].no).toBe(4)
  })

  it('comes along from room to room, all nine of them on tiles of their own', () => {
    const run = begin(5, Array.from({ length: 9 }, (_, index) => soul(index + 1)), 10)
    expect(soulsOf(run)).toHaveLength(9)
    expect(new Set(run.ghosts.map(({ x, y }) => `${x},${y}`)).size).toBe(9)
    const after = act({ ...run, stage: { at: 'offer', things: ['tape'] } }, { do: 'take', thing: 'tape' }).run
    expect(soulsOf(after)).toEqual(soulsOf(run))
  })

  it('got further, so it needs less of a rest', () => {
    const run = begin(1)
    expect(restOf(run, { no: 1, habit: 'hugger', room: 8 })).toBeLessThan(restOf(run, soul(1)))
  })
})

describe('what a ghost does', () => {
  it('hugger: somebody misses their turn, and the hit that was coming does not', () => {
    const { run } = favour({ x: 3, y: 4 }, [beast('cube', 3, 3, { do: 'strike', tiles: [{ x: 3, y: 4 }] })], ghost('hugger', 2, 3))
    expect(run.you.hp).toBe(run.you.max)
    expect(run.ghosts[0].rest).toBe(HABIT_FACTS.hugger.rest)
  })

  it('pointer: the next hit counts double', () => {
    const { run } = favour({ x: 3, y: 4 }, [beast('cube', 3, 3)], ghost('pointer', 0, 0))
    expect(run.beasts[0].marked).toBe(true)
    expect(act(run, { do: 'go', dir: 0 }).run.beasts).toHaveLength(0)
  })

  it('runner: knocks somebody back a tile and out of their plan, or into the wall', () => {
    const lit = () => beast('cube', 3, 3, { do: 'strike', tiles: [{ x: 3, y: 4 }] })
    const { run } = favour({ x: 3, y: 4 }, [lit()], ghost('runner', 2, 3))
    expect(run.beasts[0]).toMatchObject({ x: 4, y: 3 })
    expect(run.you.hp).toBe(run.you.max)
    const walled = favour({ x: 3, y: 4 }, [lit()], ghost('runner', 2, 3), (one) => ({ ...one, walls: [{ x: 4, y: 3 }] })).run
    expect(walled.beasts[0]).toMatchObject({ x: 3, y: 3, hp: 1 })
  })

  it('screamer: everybody next to you forgets what they were doing, when it matters', () => {
    const hit = { do: 'strike' as const, tiles: [{ x: 3, y: 4 }] }
    const { run } = favour({ x: 3, y: 4 }, [beast('cube', 3, 3, hit, 7), beast('cube', 2, 4, hit, 8)], ghost('screamer', 6, 6))
    expect(run.you.hp).toBe(run.you.max)
  })

  it('stand-in: takes one for you, once, and only from next to you', () => {
    const hit = { do: 'strike' as const, tiles: [{ x: 3, y: 4 }] }
    const { run } = favour({ x: 3, y: 4 }, [beast('cube', 3, 3, hit)], ghost('standin', 3, 5))
    expect(run.you.hp).toBe(run.you.max)
    expect(run.ghosts[0].rest).not.toBe(0)
    const far = act(roomWith({ x: 3, y: 4 }, [beast('cube', 3, 3, hit)], [ghost('standin', 0, 0)]), WAIT).run
    expect(far.you.hp).toBe(far.you.max - 1)
  })

  it('trainee: one damage', () => {
    expect(favour({ x: 3, y: 5 }, [beast('cube', 3, 2)], ghost('trainee', 3, 1)).run.beasts[0].hp).toBe(1)
  })

  it('sleeper: a heart for lying down next to it, and then not again for a long time', () => {
    const { run } = favour({ x: 3, y: 5 }, [beast('cube', 0, 0)], ghost('sleeper', 3, 4), (one) => ({ ...one, you: { ...one.you, hp: 1 } }))
    expect(run.you.hp).toBe(2)
    expect(act(run, WAIT).run.you.hp).toBe(2)
  })
})
