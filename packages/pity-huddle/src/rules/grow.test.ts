import { describe, expect, it } from 'bun:test'
import { roomAt, SHY, WATER } from './grow'
import { huddles, together, type Dir, type Room } from './room'
import { solve } from './solve'
import { tilt } from './tilt'

const play = (room: Room, way: readonly Dir[]) =>
  way.reduce<readonly number[]>((crowd, dir) => {
    const after = tilt(room, crowd, dir)
    if (!after || after.wet.length > 0) throw new Error('that was not a way')
    return after.crowd
  }, room.start)

/** The beginning, past the end of the climb, and numbers nobody will ever reach. */
const NUMBERS = [...Array.from({ length: 120 }, (_, index) => index + 1), 365, 1000, 4096, 99_999, 1_000_003, 2 ** 31]
const rooms = NUMBERS.map(roomAt)
/** Tilts at random, always the same ones: somebody who is not thinking. */
function luck(room: Room): number {
  let won = 0
  let dice = 7
  for (let go = 0; go < 60; go++) {
    let crowd: readonly number[] = room.start
    for (let turn = 0; turn < room.par * 3 && !together(room, crowd); turn++) {
      dice = (Math.imul(dice, 1103515245) + 12345) >>> 0
      const after = tilt(room, crowd, ((dice >>> 16) % 4) as Dir)
      if (after && after.wet.length === 0) crowd = after.crowd
    }
    won += Number(together(room, crowd))
  }
  return won / 60
}

describe('rooms', () => {
  it('has a way out of every one of them, exactly as short as it says', () => {
    for (const room of rooms) {
      const answer = solve(room)
      expect(answer, `room ${room.no}`).not.toBeNull()
      expect(answer!.way.length, `room ${room.no}`).toBe(room.par)
      expect(together(room, play(room, answer!.way)), `room ${room.no}`).toBe(true)
    }
  })

  it('starts with everybody alone, on a tile of their own', () => {
    for (const { no, wide, high, start, walls, pools, ...rest } of rooms) {
      const all = [...start, ...walls, ...pools]
      expect(new Set(all).size, `room ${no}`).toBe(all.length)
      expect(all.every((tile) => tile >= 0 && tile < wide * high)).toBe(true)
      expect(new Set(huddles({ ...rest, no, wide, high, start, walls, pools }, start)).size, `room ${no}`).toBe(start.length)
    }
  })

  it('is the same room for everybody with the same number, and another one for the next', () => {
    for (const room of rooms.slice(0, 20)) expect(roomAt(room.no)).toEqual(room)
    expect(new Set(rooms.map(({ start, walls }) => JSON.stringify([start, walls]))).size).toBe(rooms.length)
  })

  it('brings in the water and the shy one where ../play/lines says it does', () => {
    expect(rooms.filter(({ no, pools }) => no < WATER && pools.length > 0)).toEqual([])
    expect(rooms.filter(({ no, shy }) => no < SHY && shy)).toEqual([])
    expect(roomAt(WATER).pools.length).toBeGreaterThan(0)
    expect(roomAt(SHY).shy).toBe(true)
  })

  it('gets harder, and cannot be done without thinking', () => {
    const mean = (list: number[]) => list.reduce((sum, one) => sum + one, 0) / list.length
    const [early, late] = [rooms.slice(0, 10), rooms.slice(79, 120)]
    expect(mean(late.map(({ par }) => par))).toBeGreaterThan(mean(early.map(({ par }) => par)) + 3)
    expect(mean(late.map(luck))).toBeLessThan(0.12)
  })
})
