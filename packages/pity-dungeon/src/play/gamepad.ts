import type { Sheet } from '@kxb/gamepad'
import type { Desk } from './desk'
import { t } from '../german'

export const padSheet = (desk: Desk): Sheet => ({
  game: 'pity-dungeon',
  title: 'Pity Dungeon',
  playing: () => {
    const { screen, panel, run } = desk.read()
    return screen === 'play' && panel === null && run.stage.at === 'play'
  },
  // Four ways and not eight: a step costs a turn, and a slant would cost two.
  sticks: { move: { says: t('Take a step, or hit'), keys: 'arrows', ways: 4 } },
  actions: [
    { says: t('Wait a turn'), on: 'a', key: 'Space' },
    { says: t('Menu'), on: 'start', key: 'Escape', stops: true },
  ],
})
