import type { Sheet } from '@kxb/gamepad'
import type { Desk } from './desk'

export const padSheet = (desk: Desk): Sheet => {
  /** To the next pocket with something in it, that way round. From empty hands, the first. */
  const reach = (by: 1 | -1) => (down: boolean) => {
    const { hud } = desk.read()
    if (!down || !hud) return
    const size = hud.pockets.length
    const from = hud.hand ?? (by > 0 ? -1 : size)
    for (let step = 1; step <= size; step += 1) {
      const at = (from + by * step + size * 2) % size
      if (hud.pockets[at] && at !== hud.hand) return desk.hold(at)
    }
  }
  return {
    game: 'kappa-paradise',
    title: 'Kappa Paradise',
    playing: () => {
      const { screen, hud } = desk.read()
      return screen === 'village' && hud !== null && !hud.shop && !hud.talk
    },
    sticks: { move: { says: 'Walk', takes: (x, y) => desk.walk(x, y) } },
    actions: [
      { says: 'Do what the big button says', on: 'a', key: 'KeyE' },
      { says: 'Do what the small button says', on: 'b', key: 'KeyQ' },
      { says: 'Next pocket', on: 'rb', id: 'next', does: reach(1) },
      { says: 'Pocket before', on: 'lb', id: 'before', does: reach(-1) },
      { says: 'Sit', on: 'x', key: 'KeyZ' },
      { says: 'Dance', on: 'y', key: 'KeyC' },
      { says: 'Lie down', on: 'lt', key: 'KeyX' },
    ],
  }
}
