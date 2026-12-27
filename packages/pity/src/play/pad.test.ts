import { expect, test } from 'bun:test'

import { createPad } from './pad'

test('a tap is one step, and it is never lost between frames', () => {
  const pad = createPad()
  pad.hold('left', true)
  pad.hold('left', false)
  expect(pad.take(16).actions).toEqual(['left'])
  expect(pad.take(1000).actions).toEqual([])
})

test('holding waits, then runs', () => {
  const pad = createPad()
  pad.hold('right', true)
  expect(pad.take(100).actions).toHaveLength(1)
  expect(pad.take(50).actions).toHaveLength(0)
  expect(pad.take(100).actions.length).toBeGreaterThan(1)
})

test('the last direction wins, and letting go falls back to the other', () => {
  const pad = createPad()
  pad.hold('left', true)
  pad.hold('right', true)
  pad.hold('right', false)
  expect(pad.take(1).actions).toEqual(['left', 'right', 'left'])
})

test('releasing forgets what was queued', () => {
  const pad = createPad()
  pad.press('drop')
  pad.hold('down', true)
  pad.release()
  expect(pad.take(16)).toEqual({ actions: [], soft: false })
})
