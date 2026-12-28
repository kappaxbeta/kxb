import type { Sheet } from '@kxb/gamepad'
import { t } from './german'

export const padSheet = (): Sheet => ({
  game: 'pity-invasion',
  title: 'Pity Invasion',
  sticks: { move: { says: t('Slide'), keys: ['', '', 'ArrowLeft', 'ArrowRight'], ways: 4 } },
  actions: [{ says: t('Fire'), on: 'a', key: 'Space' }],
})
