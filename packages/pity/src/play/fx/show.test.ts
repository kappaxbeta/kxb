import { expect, test } from 'bun:test'

import { act, newGame, type Game } from '../../rules/game'
import { createShow } from './show'

const cleared = (game: Game, rows: number[]): Game => ({
  ...game,
  cleared: { id: game.cleared.id + 1, rows, points: 100 },
})

test('a row is an explosion, four are a bigger one, and both burn out', () => {
  const game = newGame(1)
  const sparksFor = (rows: number[]) => {
    const show = createShow(false)
    show.advance(game, 16)
    const after = cleared(game, rows)
    const count = show.advance(after, 16).sparks.length
    for (let i = 0; i < 200; i++) show.advance(after, 16)
    expect(show.advance(after, 16).sparks).toHaveLength(0)
    return count
  }
  expect(sparksFor([21])).toBeGreaterThan(50)
  expect(sparksFor([18, 19, 20, 21])).toBeGreaterThan(sparksFor([21]) * 4)
})

test('asked to be calm, nothing flies and nothing shakes', () => {
  const show = createShow(true)
  const game = newGame(1)
  show.advance(game, 16)
  const state = show.advance(cleared(act(game, 'drop'), [21]), 16)
  expect(state.sparks).toHaveLength(0)
  expect(state.shake).toBe(0)
  expect(state.clear?.rows).toEqual([19])
})

test('starting again clears the air', () => {
  const show = createShow(false)
  const game = newGame(1)
  show.advance(game, 16)
  expect(show.advance(act(game, 'drop'), 16).trail).not.toBeNull()
  expect(show.advance(newGame(2), 16).trail).toBeNull()
})
