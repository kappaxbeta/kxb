import type { Sheet } from '@kxb/gamepad'
import { t } from './german'

export const padSheet = (): Sheet => ({
  game: 'pity-bowling',
  title: 'Pity Bowling',
  sticks: { move: { says: t('Step along the line'), keys: ['', '', 'ArrowLeft', 'ArrowRight'], ways: 4 }, look: { says: t('Spin'), keys: ['', '', 'KeyA', 'KeyD'], ways: 4 } },
  actions: [
    { says: t('Bowl'), on: 'a', key: 'Space' },
    { says: t('Spin left'), on: 'lb', key: 'KeyA' },
    { says: t('Spin right'), on: 'rb', key: 'KeyD' },
  ],
})
