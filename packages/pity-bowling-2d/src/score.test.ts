import { describe, expect, test } from 'bun:test'

import { frameRolls, marks, progress, settledScore, totals } from './score'

const repeat = (n: number, rolls: number[]) => Array.from({ length: n }, () => rolls).flat()

describe('totals', () => {
  test('a perfect game is 300', () => {
    expect(settledScore(repeat(12, [10]))).toBe(300)
  })

  test('all spares with a five on the end is 150', () => {
    expect(settledScore(repeat(21, [5]))).toBe(150)
  })

  test('nines and misses are 90', () => {
    expect(settledScore(repeat(10, [9, 0]))).toBe(90)
  })

  test('a strike waits for its two balls', () => {
    expect(totals([10, 3])[0]).toBeNull()
    expect(totals([10, 3, 4]).slice(0, 2)).toEqual([17, 24])
  })

  test('a blank total blanks everything after it', () => {
    const t = totals([5, 5])
    expect(t.every(x => x === null)).toBe(true)
  })
})

describe('marks', () => {
  test('frames one to nine', () => {
    expect(marks([10], false)).toEqual(['', 'X'])
    expect(marks([7, 3], false)).toEqual(['7', '/'])
    expect(marks([0, 4], false)).toEqual(['-', '4'])
  })

  test('the tenth reads each ball against its own rack', () => {
    expect(marks([10, 10, 10], true)).toEqual(['X', 'X', 'X'])
    expect(marks([10, 7, 3], true)).toEqual(['X', '7', '/'])
    expect(marks([6, 4, 10], true)).toEqual(['6', '/', 'X'])
    expect(marks([3, 4], true)).toEqual(['3', '4'])
  })
})

describe('progress', () => {
  test('a strike moves straight to the next frame', () => {
    expect(progress([10])).toEqual({ frame: 1, ball: 0, fresh: true, over: false })
  })

  test('the second ball is at what is left', () => {
    expect(progress([3])).toEqual({ frame: 0, ball: 1, fresh: false, over: false })
  })

  test('the tenth gives a third ball only for a mark', () => {
    const nine = repeat(9, [10])
    expect(progress([...nine, 3, 4]).over).toBe(true)
    expect(progress([...nine, 3, 7])).toEqual({ frame: 9, ball: 2, fresh: true, over: false })
    expect(progress([...nine, 10, 4])).toEqual({ frame: 9, ball: 2, fresh: false, over: false })
    expect(progress([...nine, 10, 10])).toEqual({ frame: 9, ball: 2, fresh: true, over: false })
    expect(progress([...nine, 10, 10, 10]).over).toBe(true)
  })

  test('frames split where strikes end them', () => {
    expect(frameRolls([10, 3, 4, 10])).toEqual([[10], [3, 4], [10]])
  })
})
