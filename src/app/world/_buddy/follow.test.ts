import { describe, expect, test } from 'bun:test'
import { clipFor, follow, type Standing } from '@/app/world/_buddy/follow'

const NORTH = { x: 0, z: -1 }

describe('a buddy keeping up', () => {
  test('arrives at your right hand, a little behind', () => {
    const { here, speed } = follow(null, { x: 0, z: 0 }, 2, NORTH, 0.016)
    expect(here.x).toBeCloseTo(1.3)
    expect(here.z).toBeCloseTo(0.7)
    expect(here.y).toBe(2)
    expect(speed).toBe(0)
  })

  test('walks after you and stops when he is there', () => {
    let at: Standing | null = follow(null, { x: 0, z: 0 }, 0, NORTH, 0.016).here
    const first = follow(at, { x: 0, z: -5 }, 0, NORTH, 0.016)
    expect(clipFor(first.speed, false)).toBe('run')
    let speed = first.speed
    for (let i = 0; i < 300; i++) ({ here: at, speed } = follow(at, { x: 0, z: -5 }, 0, NORTH, 0.016))
    expect(speed).toBe(0)
    expect(Math.hypot(at.x - 1.3, at.z + 4.3)).toBeLessThan(0.36)
  })

  test('is simply there after a teleport', () => {
    const at = follow(null, { x: 0, z: 0 }, 0, NORTH, 0.016).here
    const { here, speed } = follow(at, { x: 100, z: 0 }, 3, NORTH, 0.016)
    expect(here.x).toBeCloseTo(101.3)
    expect(here.y).toBe(3)
    expect(speed).toBe(0)
  })

  test('dances only when he has nowhere to go', () => {
    expect(clipFor(0, true)).toBe('dance')
    expect(clipFor(2, true)).toBe('walk')
  })
})
