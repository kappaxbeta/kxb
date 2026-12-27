import { describe, expect, test } from 'bun:test'
import { codesOf, keyOf, waysOf } from './keys'
import { distance } from './ring'
import type { Button } from './buttons'

const none = new Set<Button>()

describe('a stick as keys', () => {
  test('a nudge is nothing, a push is a way, a slant is two', () => {
    expect([...waysOf({ x: 0.3, y: 0 }, none)]).toEqual([])
    expect([...waysOf({ x: 0.9, y: 0.1 }, none)]).toEqual(['right'])
    expect([...waysOf({ x: -0.7, y: -0.7 }, none)].sort()).toEqual(['left', 'up'])
  })
  test('four ways never gives two, not even exactly between them', () => {
    for (let at = 0; at < 32; at += 1) {
      const angle = (at / 32) * Math.PI * 2
      expect(waysOf({ x: Math.cos(angle), y: Math.sin(angle) }, none, 4).size).toBe(1)
    }
  })
  test('what is held lets go later than it took hold', () => {
    expect(waysOf({ x: 0.42, y: 0 }, new Set(['right'])).size).toBe(1)
    expect(waysOf({ x: 0.42, y: 0 }, none).size).toBe(0)
  })
  test('ways are codes, and codes are what a keyboard would have said', () => {
    expect(codesOf(['up', 'left'], 'letters')).toEqual(['KeyW', 'KeyA'])
    expect(['Space', 'KeyQ', 'Digit3', 'ArrowLeft', 'ShiftLeft', 'Escape', 'BracketLeft'].map(keyOf)).toEqual([' ', 'q', '3', 'ArrowLeft', 'Shift', 'Escape', '['])
  })
})

describe('the ring', () => {
  const box = (x: number, y: number) => ({ x, y, w: 100, h: 40 })
  test('goes to what is that way, and to the row before the corner', () => {
    expect(distance(box(0, 0), box(-200, 0), 'right')).toBeNull()
    expect(distance(box(0, 0), box(220, 0), 'right')!).toBeLessThan(distance(box(0, 0), box(120, 90), 'right')!)
  })
})
