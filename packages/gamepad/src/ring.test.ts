import { expect, test } from 'bun:test'
import { distance } from './ring'

const box = (x: number, y: number, w = 100, h = 40) => ({ x, y, w, h })

test('the next one along is the nearest that way', () => {
  expect(distance(box(0, 0), box(120, 0), 'right')).toBeLessThan(distance(box(0, 0), box(240, 0), 'right')!)
  expect(distance(box(0, 0), box(120, 0), 'left')).toBeNull()
})

test('beside it and a little lower is not down', () => {
  // The cookies: a link far to the left, whose line sits lower than the button does.
  expect(distance(box(974, 663, 90, 42), box(541, 700, 50, 18), 'down')).toBeNull()
  expect(distance(box(974, 663, 90, 42), box(541, 700, 50, 18), 'left')).not.toBeNull()
  // A button that is lower, and a bit to the side, is.
  expect(distance(box(0, 0), box(130, 80), 'down')).not.toBeNull()
})
