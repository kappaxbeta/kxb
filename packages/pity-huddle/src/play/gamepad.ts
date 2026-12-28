import type { Sheet } from '@kxb/gamepad'
import { t } from '../german'
import type { Desk } from './desk'

export const padSheet = (desk: Desk): Sheet => ({
  game: 'pity-huddle',
  title: 'Pity Huddle',
  playing: () => {
    const { screen, panel, solved } = desk.read()
    return screen === 'play' && panel === null && !solved
  },
  sticks: { move: { says: t('Tilt the floor'), keys: 'arrows', ways: 4 } },
  actions: [
    { says: t('Take one back'), on: 'b', key: 'KeyZ' },
    { says: t('Ask for pity'), on: 'x', key: 'KeyH' },
    { says: t('Start this one over'), on: 'y', key: 'KeyR' },
    { says: t('Menu'), on: 'start', key: 'Escape', stops: true },
  ],
})
