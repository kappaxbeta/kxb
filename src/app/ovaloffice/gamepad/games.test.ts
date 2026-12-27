import { expect, test } from 'bun:test'
import { BUTTONS } from '@kxb/gamepad'
import games from './games.json'
import { collect } from '../../../../scripts/gamepad-games'

test('the list the backoffice shows is the one the games are played with', async () => {
  // Stale? bun scripts/gamepad-games.ts
  expect(games).toEqual(await collect())
})

test('every action has a name, words and a button of its own', () => {
  expect(games.length).toBeGreaterThan(20)
  for (const { game, actions } of games) {
    expect(new Set(actions.map((action) => action.id)).size, game).toBe(actions.length)
    expect(new Set(actions.map((action) => action.on)).size, game).toBe(actions.length)
    for (const action of actions) {
      expect(action.says.trim(), game).not.toBe('')
      expect([...BUTTONS] as string[], game).toContain(action.on)
    }
  }
})
