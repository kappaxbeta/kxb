import type { Sheet } from '@kxb/gamepad'
import type { Desk } from './desk'

export const padSheet = (desk: Desk): Sheet => ({
  game: 'pity-dungeon',
  title: 'Pity Dungeon',
  playing: () => {
    const { screen, panel, run } = desk.read()
    return screen === 'play' && panel === null && run.stage.at === 'play'
  },
  // Four ways and not eight: a step costs a turn, and a slant would cost two.
  sticks: { move: { says: 'Take a step, or hit', keys: 'arrows', ways: 4 } },
  actions: [
    { says: 'Wait a turn', on: 'a', key: 'Space' },
    { says: 'Menu', on: 'start', key: 'Escape', stops: true },
  ],
})
