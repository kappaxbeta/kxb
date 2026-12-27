import { describe, expect, test } from 'bun:test'
import { position, settled, sheet } from './score'

describe('position', () => {
  test('a new game is frame one, ball one, a full rack', () => {
    expect(position([])).toEqual({ frame: 0, ball: 0, fresh: true, over: false })
  })

  test('after a first ball that left pins, the second faces what is left', () => {
    expect(position([7])).toEqual({ frame: 0, ball: 1, fresh: false, over: false })
  })

  test('a strike ends the frame', () => {
    expect(position([10])).toEqual({ frame: 1, ball: 0, fresh: true, over: false })
  })

  test('the tenth gives a third ball after a spare, on a fresh rack', () => {
    const nine = Array(18).fill(0)
    expect(position([...nine, 4, 6])).toEqual({ frame: 9, ball: 2, fresh: true, over: false })
  })

  test('the tenth gives a third ball after a strike, on what the second left', () => {
    const nine = Array(18).fill(0)
    expect(position([...nine, 10, 3])).toEqual({ frame: 9, ball: 2, fresh: false, over: false })
  })

  test('an open tenth ends the game after two', () => {
    const nine = Array(18).fill(0)
    expect(position([...nine, 3, 4]).over).toBe(true)
  })
})

describe('sheet', () => {
  test('the perfect game is 300', () => {
    expect(settled(Array(12).fill(10))).toBe(300)
  })

  test('all gutters is 0, and the game is over', () => {
    const rolls = Array(20).fill(0)
    expect(settled(rolls)).toBe(0)
    expect(position(rolls).over).toBe(true)
  })

  test('all spares of 5 is 150', () => {
    expect(settled(Array(21).fill(5))).toBe(150)
  })

  test('a strike waits for its two bonus balls', () => {
    const frames = sheet([10, 3])
    expect(frames[0].total).toBeNull()
    expect(sheet([10, 3, 4])[0].total).toBe(17)
    expect(sheet([10, 3, 4])[1].total).toBe(24)
  })

  test('marks read the way a scoresheet does', () => {
    const frames = sheet([10, 7, 3, 0, 9, 10, 10])
    expect(frames[0].marks).toEqual(['', 'X'])
    expect(frames[1].marks).toEqual(['7', '/'])
    expect(frames[2].marks).toEqual(['-', '9'])
  })

  test('a total is never shown after one that is still pending', () => {
    const frames = sheet([10, 10, 3])
    expect(frames[0].total).toBe(23)
    expect(frames[1].total).toBeNull()
    expect(frames[2].total).toBeNull()
  })

  test('the tenth frame marks each ball against the rack it faced', () => {
    const nine = Array(18).fill(0)
    expect(sheet([...nine, 10, 10, 10])[9].marks).toEqual(['X', 'X', 'X'])
    expect(sheet([...nine, 10, 4, 6])[9].marks).toEqual(['X', '4', '/'])
    expect(sheet([...nine, 3, 7, 10])[9].marks).toEqual(['3', '/', 'X'])
  })
})
