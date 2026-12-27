import { describe, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { JOYSTICK_XPS, takesJoystick } from './joystick'

describe('the joystick sticker', () => {
  test('is only promised for games that exist', () => {
    const missing = JOYSTICK_XPS.filter(
      (id) => !existsSync(path.join(process.cwd(), 'public', 'xp', 'xps', `${id}.xp.json`)),
    )
    expect(missing).toEqual([])
  })

  test('answers for a listed game and nothing else', () => {
    expect(takesJoystick('sidestep', ['sidestep'])).toBe(true)
    expect(takesJoystick('first-room', ['sidestep'])).toBe(false)
    expect(takesJoystick('not a reference', ['sidestep'])).toBe(false)
  })
})
