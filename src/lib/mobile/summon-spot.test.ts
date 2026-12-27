import { describe, expect, test } from 'bun:test'
import { summonSpot } from './summon-spot'

const floor = Array.from({ length: 21 * 21 }, (_, i) => ({ x: (i % 21) - 10, y: 0, z: Math.floor(i / 21) - 10 }))
const eyes = { x: 0.5, y: 2.7, z: 0.5 }

describe('where a phone summons', () => {
  test('three cells ahead, on top of the floor', () => {
    expect(summonSpot(eyes, 0, floor, [])).toEqual({ x: 0, y: 1, z: 3 })
    expect(summonSpot(eyes, Math.PI / 2, floor, [])).toEqual({ x: 3, y: 1, z: 0 })
  })

  test('never inside something already standing there', () => {
    const first = summonSpot(eyes, 0, floor, [])!
    const second = summonSpot(eyes, 0, floor, [first])!
    expect(second).not.toEqual(first)
    expect(summonSpot(eyes, 0, floor, [first, second])).not.toEqual(second)
  })

  test('a wall ahead sends it beside the wall', () => {
    const wall = [1, 2, 3, 4].map((y) => ({ x: 0, y, z: 3 }))
    const at = summonSpot(eyes, 0, [...floor, ...wall], [])!
    expect(at.x === 0 && at.z === 3).toBe(false)
    expect(at.y).toBe(1)
  })

  test('nowhere is an answer', () => {
    const packed = floor.flatMap(({ x, z }) => [1, 2, 3].map((y) => ({ x, y, z })))
    expect(summonSpot(eyes, 0, [...floor, ...packed], [])).toBeNull()
  })
})
