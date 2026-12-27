import { describe, expect, test } from 'bun:test'
import { growNight } from '../night'
import { ahead, enter, leave, move, newHeist, paceOf, RUN, shows, swap } from './index'
import { heistOf, put, quiet, who } from './testing'

describe('the jobs', () => {
  test('are all done, by two, three or four', () => {
    for (const many of [2, 3, 4]) {
      const { heist } = heistOf(many)
      expect([...new Set(heist.thieves.flatMap((one) => one.jobs))].sort()).toEqual(['eyes', 'hands', 'keys'])
      expect(heist.thieves.every((one) => one.jobs.length > 0)).toBe(true)
    }
    expect(heistOf(4).heist.thieves.filter((one) => one.jobs.includes('hands'))).toHaveLength(2)
  })

  test('a fifth person is turned away', () => {
    const { heist } = heistOf(4)
    expect(enter(heist, 'late', 'LATE')).toBeNull()
  })

  test('are dealt again when somebody goes, and everybody else keeps theirs where they can', () => {
    for (const gone of [0, 1, 2, 3]) {
      const { heist } = heistOf(4)
      const before = new Map(heist.thieves.map((one) => [one.id, one.jobs[0]]))
      leave(heist, `t${gone}`)
      expect(heist.thieves.flatMap((one) => one.jobs).sort()).toEqual(['eyes', 'hands', 'keys'])
      expect(heist.thieves.filter((one) => before.get(one.id) !== one.jobs[0]).length).toBeLessThanOrEqual(1)
    }
  })

  test('can be swapped', () => {
    const heist = newHeist(5)
    enter(heist, 'ann', 'ANN')
    enter(heist, 'bob', 'BOB')
    const [ann, bob] = heist.thieves
    const [first, second] = [ann.jobs, bob.jobs]
    swap(heist.thieves, ann, second[0])
    expect([ann.jobs, bob.jobs]).toEqual([second, first])
  })
})

describe('what each is for', () => {
  test('only Eyes sees a guard through a wall, and where they are going', () => {
    const { heist } = heistOf(3)
    const night = growNight(5)
    const [eyes, keys] = [who(heist, 'eyes'), who(heist, 'keys')]
    const wall = night.plan.rooms[0]
    const guard = heist.guards[0]
    Object.assign(guard, { x: wall.x + 7, y: wall.y })
    // The other side of the wall between the first room and the next, away from the door.
    for (const one of [eyes, keys]) put(one, { x: wall.x + 9, y: wall.y })
    expect(shows(heist, night, eyes, guard)).toBe(true)
    expect(shows(heist, night, keys, guard)).toBe(false)
    expect(ahead(night, eyes, guard, 0).length).toBeGreaterThan(4)
    expect(ahead(night, keys, guard, 0)).toEqual([])
    put(eyes, { x: wall.x + 30, y: wall.y + 20 })
    expect(shows(heist, night, eyes, guard)).toBe(false)
  })

  test('only Keys opens a lock, in two seconds, and it stops people until then', () => {
    const { heist, run } = heistOf(3)
    quiet(heist)
    const night = growNight(5)
    const door = night.plan.doors.find((one) => one.locked && one.upright)!
    const spot = { x: door.tiles[0].x - 1, y: door.tiles[0].y }
    const [hands, keys] = [who(heist, 'hands'), who(heist, 'keys')]
    put(hands, spot)
    run(3)
    expect(heist.doors[door.id].open).toBe(false)
    const push = () => {
      for (let t = 0; t < 2; t += 1 / 30) move(hands, night, heist, { x: 1, y: 0 }, RUN, 1 / 30)
    }
    push()
    expect(hands.x).toBeLessThan(door.tiles[0].x)
    put(keys, spot)
    run(1.5)
    expect(heist.doors[door.id].open).toBe(false)
    run(0.7)
    expect(heist.doors[door.id].open).toBe(true)
    push()
    expect(hands.x).toBeGreaterThan(door.tiles[0].x)
  })

  test('only Hands lifts, and is slower for it', () => {
    const { heist, run } = heistOf(3)
    quiet(heist)
    const [eyes, hands] = [who(heist, 'eyes'), who(heist, 'hands')]
    const heavy = growNight(5).loot.findIndex((piece) => piece.kind === 'bust')
    put(eyes, heist.bags[heavy])
    run(0.2)
    expect(heist.bags[heavy].by).toBe('')
    put(hands, heist.bags[heavy])
    run(0.2)
    expect(heist.bags[heavy].by).toBe(hands.id)
    expect(paceOf(heist, hands.id)).toBeLessThan(RUN / 2)
    expect(paceOf(heist, eyes.id)).toBe(RUN)
  })
})
