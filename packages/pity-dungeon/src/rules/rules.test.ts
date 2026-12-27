import { describe, expect, it } from 'bun:test'
import { BEASTS } from './beasts'
import { choose } from './bot'
import { START, steps } from './grid'
import { untilLate } from './late'
import { growRoom, LAST_ROOM, whole } from './rooms'
import { act, begin } from './run'
import { threats, type Run } from './state'
import { beast, roomWith } from './testing'
import type { Thing } from './things'

const WAIT = { do: 'wait' } as const
const UP = { do: 'go', dir: 0 } as const
const holding = (run: Run, ...things: Thing[]): Run => ({ ...run, things })

describe('a room', () => {
  it('can always be walked all over, and nobody starts on top of you', () => {
    for (let seed = 0; seed < 300; seed++) {
      const room = seed % (LAST_ROOM + 1)
      const { walls, beasts } = growRoom({ dice: seed * 7919 }, room)
      expect(whole(walls)).toBe(true)
      expect(beasts.length).toBeGreaterThan(0)
      expect(new Set(beasts.map(({ at }) => `${at.x},${at.y}`)).size).toBe(beasts.length)
      for (const { at } of beasts) {
        expect(walls.some((wall) => wall.x === at.x && wall.y === at.y)).toBe(false)
        expect(steps(at, START)).toBeGreaterThanOrEqual(4)
      }
    }
  })

  it('is the same from the same seed, and a step is refused into a wall', () => {
    expect(begin(42)).toEqual(begin(42))
    const run = roomWith({ x: 3, y: 6 }, [beast('bust', 0, 0)])
    expect(act(run, { do: 'go', dir: 2 }).out).toEqual([])
    expect(act(run, { do: 'go', dir: 9 }).out).toEqual([])
  })

  it('does not wait for ever: somebody else walks in', () => {
    let run = roomWith({ x: 3, y: 6 }, [beast('bust', 0, 0)])
    run.walls = [{ x: 1, y: 0 }, { x: 0, y: 1 }]
    for (let turn = untilLate(run); turn > 0; turn--) run = act(run, WAIT).run
    expect(run.beasts).toHaveLength(2)
  })
})

describe('a turn', () => {
  it('never hurts a tile that was not lit up before you chose', () => {
    for (let seed = 1; seed <= 25; seed++) {
      let run = begin(seed * 31, [], 1)
      for (let turn = 0; turn < 60 && run.stage.at === 'play'; turn++) {
        const lit = threats(run)
        const { run: after, out } = act(run, choose(run, 1))
        for (const what of out) if (what.type === 'hurt' && what.who === 0) expect(lit).toContainEqual(what.at)
        run = after
      }
    }
  })

  it('costs one heart at most, however many of them agree', () => {
    const hit = { do: 'strike' as const, tiles: [{ x: 3, y: 4 }] }
    const run = roomWith({ x: 3, y: 4 }, [beast('cube', 3, 3, hit, 1), beast('cube', 2, 4, hit, 2), beast('cube', 4, 4, hit, 3)])
    expect(act(run, WAIT).run.you.hp).toBe(run.you.hp - 1)
  })

  it('leaves the run it was given alone', () => {
    const run = begin(9)
    const before = JSON.stringify(run)
    act(run, UP)
    act(run, WAIT)
    expect(JSON.stringify(run)).toBe(before)
  })

  it('lets them hit each other', () => {
    const line = { do: 'strike' as const, tiles: [{ x: 1, y: 2 }, { x: 2, y: 2 }] }
    const run = roomWith({ x: 3, y: 6 }, [beast('bust', 0, 2, line, 1), beast('cursor', 2, 2, { do: 'rest' }, 2)])
    expect(act(run, WAIT).run.beasts.map(({ kind }) => kind)).toEqual(['bust'])
  })
})

describe('a thing', () => {
  const next = () => roomWith({ x: 3, y: 4 }, [beast('bust', 3, 3, undefined, 1), beast('bust', 3, 2, undefined, 2), beast('bust', 0, 0, undefined, 3)])
  const hp = (run: Run, id: number) => run.beasts.find((one) => one.id === id)?.hp ?? 0

  it('tape and straw: harder, and further', () => {
    expect(hp(act(next(), UP).run, 1)).toBe(BEASTS.bust.hp - 1)
    expect(hp(act(holding(next(), 'tape'), UP).run, 1)).toBe(0)
    expect(hp(act(holding(next(), 'straw'), UP).run, 2)).toBe(BEASTS.bust.hp - 1)
  })

  it('cola: a turn waited is worth two more', () => {
    const run = act(holding(roomWith({ x: 3, y: 4 }, [beast('manager', 3, 3)]), 'cola'), WAIT).run
    expect(hp(act(run, UP).run, 7)).toBe(BEASTS.manager.hp - 3)
  })

  it('skates: knock somebody out and nobody else gets a go', () => {
    const run = holding(next(), 'tape', 'skates')
    expect(act(run, UP).out.some((what) => what.type === 'go')).toBe(false)
  })

  it('wrap and shades: the first is free, and the second is returned', () => {
    const hit = { do: 'strike' as const, tiles: [{ x: 3, y: 4 }] }
    const run = holding(roomWith({ x: 3, y: 4 }, [beast('cube', 3, 3, hit)]), 'shades')
    run.you.wrap = true
    const once = act(run, WAIT).run
    expect(once.you.hp).toBe(run.you.hp)
    const twice = act({ ...once, beasts: [beast('cube', 3, 3, hit)] }, WAIT).run
    expect(twice.you.hp).toBe(run.you.hp - 1)
    expect(twice.beasts[0].hp).toBe(1)
  })

  it('is offered after every room, and only what was offered can be taken', () => {
    const run = act(roomWith({ x: 3, y: 4 }, [beast('cursor', 3, 3)]), UP).run
    expect(run.stage.at).toBe('offer')
    if (run.stage.at !== 'offer') return
    const { things } = run.stage
    expect(things).toHaveLength(2)
    const other = (['tape', 'soda', 'wrap'] as Thing[]).find((thing) => !things.includes(thing))!
    expect(act(run, { do: 'take', thing: other }).out).toEqual([])
    expect(act(run, { do: 'take', thing: things[0] }).run.room).toBe(1)
  })
})
