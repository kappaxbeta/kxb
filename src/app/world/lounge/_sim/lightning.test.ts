import { expect, test } from 'bun:test'
import { LIGHTNING_REACH, nearestFoe } from './lightning'

const body = (x: number, health = 100) => ({ current: { x, y: 0, z: 0 }, health })
const me = { x: 0, y: 0, z: 0 }

test('the nearest body is struck', () => {
  const room = new Map([['far', body(9)], ['near', body(-4)], ['farther', body(12)]])
  expect(nearestFoe(me, room)?.id).toBe('near')
})

test('a team-mate and somebody already down are passed over', () => {
  const room = new Map([['friend', body(1)], ['down', body(2, 0)], ['foe', body(8)]])
  expect(nearestFoe(me, room, (id) => id !== 'friend')?.id).toBe('foe')
})

test('out of reach, or nobody there, is nobody', () => {
  expect(nearestFoe(me, new Map([['foe', body(LIGHTNING_REACH + 1)]]))).toBeNull()
  expect(nearestFoe(me, null)).toBeNull()
})
