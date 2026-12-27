import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { bindingsOf, forget, moveTo, rebind, settle } from './bindings'
import type { Action, Sheet } from './sheet'

const jump: Action = { says: 'Jump', on: 'a', key: 'Space' }
const fire: Action = { says: 'Fire', on: 'b', key: 'KeyF' }
const duck: Action = { says: 'Duck', on: 'x', key: 'KeyC' }
const actions = [jump, fire, duck]
const sheet = (game: string): Sheet => ({ game, title: game, actions })

const kept = new Map<string, string>()
beforeEach(() => {
  kept.clear()
  const localStorage = { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value), removeItem: (key: string) => void kept.delete(key) }
  Object.assign(globalThis, { window: { localStorage } })
})
// Every test shares one global, and to some of them a window means a browser.
afterEach(() => void Reflect.deleteProperty(globalThis, 'window'))

describe('moving buttons', () => {
  test('everything starts where its game put it', () => {
    expect([...settle(actions, {}).values()]).toEqual(['a', 'b', 'x'])
  })
  test('onto a free button, and only that is remembered', () => {
    const moved = moveTo(actions, {}, jump, 'rt')
    expect(moved).toEqual({ Space: 'rt' })
    expect(settle(actions, moved).get(jump)).toBe('rt')
  })
  test('onto a taken one, and the two trade', () => {
    const at = settle(actions, moveTo(actions, {}, jump, 'b'))
    expect([at.get(jump), at.get(fire), at.get(duck)]).toEqual(['b', 'a', 'x'])
  })
  test('and back again, which is nothing to remember', () => {
    expect(moveTo(actions, moveTo(actions, {}, jump, 'b'), jump, 'a')).toEqual({})
  })
  test('no two things are ever on one button', () => {
    let moved = {}
    for (const [action, button] of [[jump, 'x'], [fire, 'x'], [duck, 'b'], [jump, 'b'], [fire, 'lt']] as const) {
      moved = moveTo(actions, moved, action, button)
      const on = [...settle(actions, moved).values()]
      expect(on).not.toContain(null)
      expect(new Set(on).size).toBe(3)
    }
  })
  test('it is kept in the browser, by game, and can be put back', () => {
    const one = sheet('one')
    rebind(one, jump, 'y')
    expect(JSON.parse(kept.get('kxb.gamepad.one')!)).toEqual({ Space: 'y' })
    expect(bindingsOf(sheet('two')).get(jump)).toBe('a')
    forget(one)
    expect(kept.size).toBe(0)
    expect(bindingsOf(one).get(jump)).toBe('a')
  })
  test('nonsense in storage is nobody\'s button', () => {
    kept.set('kxb.gamepad.odd', '{"Space":"banana"}')
    expect(bindingsOf(sheet('odd')).get(jump)).toBe('a')
  })
})
