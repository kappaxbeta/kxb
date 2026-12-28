import type { Sheet } from '@kxb/gamepad'
import { t } from './german'

export const padSheet = (): Sheet => ({
  game: 'pity-king',
  title: 'Pity King',
  sticks: { move: { says: t('Run and climb'), keys: 'arrows' } },
  actions: [{ says: t('Jump'), on: 'a', key: 'Space' }],
})
