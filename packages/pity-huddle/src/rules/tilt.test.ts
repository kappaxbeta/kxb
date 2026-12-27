import { describe, expect, it } from 'bun:test'
import { huddles, together, type Room } from './room'
import { tilt } from './tilt'

/** Drawn: # a pillar, ~ water, o somebody, S the shy one. */
function draw(...rows: string[]): Room {
  const all = rows.join('')
  const find = (sign: string) => [...all].flatMap((one, tile) => (one === sign ? [tile] : []))
  const shy = find('S')
  return { no: 1, wide: rows[0].length, high: rows.length, walls: find('#'), pools: find('~'), start: [...shy, ...find('o')], shy: shy.length > 0, par: 0 }
}
const RIGHT = 1
const DOWN = 2

describe('a tilt', () => {
  it('slides everybody until something stops them', () => {
    const room = draw('o....', '.....', 'o..#.')
    expect(tilt(room, room.start, RIGHT)).toEqual({ crowd: [4, 12], far: [4, 2], wet: [] })
  })

  it('is no tilt when nobody would move', () => {
    const room = draw('....o', '..o#.')
    expect(tilt(room, room.start, RIGHT)).toBeNull()
  })

  it('stops people behind each other, and then they hold on', () => {
    const room = draw('o.o..')
    const after = tilt(room, room.start, RIGHT)!
    expect(after.crowd).toEqual([3, 4])
    expect(together(room, after.crowd)).toBe(true)
  })

  it('moves a huddle as one, so a pillar in front of one of them holds up both', () => {
    const room = draw('oo...', '.#...', '.....')
    // The one on the right has a pillar under it. The other has nothing, and stays too.
    expect(tilt(room, room.start, DOWN)).toBeNull()
    expect(tilt(room, room.start, RIGHT)!.crowd).toEqual([3, 4])
  })

  it('is stopped by a huddle that is itself stopped somewhere else', () => {
    const room = draw('o.o.', '..o#')
    expect(tilt(room, room.start, RIGHT)!.crowd).toEqual([1, 2, 6])
  })

  it('does not let two who only pass each other hold on', () => {
    const room = draw('o...', '..#.', '....', '...o')
    const after = tilt(room, room.start, RIGHT)!
    expect(new Set(huddles(room, after.crowd)).size).toBe(2)
  })

  it('never moves the shy one, nor anybody who has hold of it', () => {
    const room = draw('oS..o', '.....')
    const after = tilt(room, room.start, DOWN)!
    expect(after.crowd).toEqual([1, 0, 9])
    expect(after.far).toEqual([0, 0, 1])
  })

  it('ends in the water for whoever comes to it, at once and for everybody', () => {
    const room = draw('o.~..', 'o....')
    expect(tilt(room, room.start, RIGHT)).toEqual({ crowd: [2, 7], far: [2, 2], wet: [0] })
  })
})
