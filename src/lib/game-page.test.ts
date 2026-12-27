import { describe, expect, it } from 'bun:test'
import { isGamePage } from './game-page'

describe('a page that is only a game', () => {
  it('is one with an address of its own, or a level opened from the shop front', () => {
    for (const path of ['/experiment/pity-shooter', '/experiment/bowling', '/experiment/kappa-jungle-run', '/experiment/kappa-digital', '/browse/xp/pity-golf/play', '/xp/shooter']) {
      expect(isGamePage(path)).toBe(true)
    }
  })

  it('is not a page about a game, an editor, or a game inside a space', () => {
    for (const path of ['/browse', '/browse/xp/pity-golf', '/experiment/ink', '/xp', '/xp/new', '/xp/a/edit', '/t/alpha/play/pity-golf']) {
      expect(isGamePage(path)).toBe(false)
    }
  })
})
