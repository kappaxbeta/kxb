import { afterEach, describe, expect, test } from 'bun:test'
import { carry, movedOf, over, setHouse, startsOn } from './house'
import type { Action } from './sheet'

const actions: Action[] = [
  { says: 'Jump', on: 'a', key: 'Space' },
  { says: 'Fire', on: 'b', key: 'KeyF' },
  { says: 'Duck', on: 'x', key: 'KeyC' },
]
const game = { game: 'one', actions }
const at = (): string[] => [...startsOn(game).values()]
afterEach(() => setHouse({ general: {}, games: {} }))

describe('where a button starts out', () => {
  test('where the game put it', () => {
    expect(at()).toEqual(['a', 'b', 'x'])
  })
  test('the general map turns one button into another, in every game', () => {
    setHouse({ general: { a: 'b' }, games: {} })
    expect(at()).toEqual(['b', 'a', 'x'])
  })
  test('the document says more than the general map, and the game\'s own setting more than the document', () => {
    setHouse({ general: { a: 'y' }, games: {} })
    const stop = carry('one', { Space: 'rt' })
    expect(at()).toEqual(['rt', 'b', 'x'])
    setHouse({ general: { a: 'y' }, games: { one: { Space: 'lb' }, two: { Space: 'rb' } } })
    expect(at()).toEqual(['lb', 'b', 'x'])
    stop()
    setHouse({ general: {}, games: {} })
    expect(at()).toEqual(['a', 'b', 'x'])
  })
  test('a document speaks for its own game only', () => {
    const stop = carry('two', { Space: 'rt' })
    expect(at()).toEqual(['a', 'b', 'x'])
    stop()
  })
  test('a layer that sends three round in a ring does', () => {
    expect([...over(startsOn(game), { Space: 'b', KeyF: 'x', KeyC: 'a' }).values()]).toEqual(['b', 'x', 'a'])
  })
  test('what is not a button, or is the panel\'s, moves nothing', () => {
    expect(movedOf({ Space: 'banana', KeyF: 'back', KeyC: 'y' })).toEqual({ KeyC: 'y' })
    expect(movedOf(['a'])).toEqual({})
    expect(movedOf(null)).toEqual({})
  })
})
