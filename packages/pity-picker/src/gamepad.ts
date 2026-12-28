import type { Sheet } from '@kxb/gamepad'
import { t } from './german'

export const padSheet = (): Sheet => ({
  game: 'pity-picker',
  title: 'Pity Picker',
  sticks: { move: { says: t('Turn'), keys: 'arrows', ways: 4 } },
  actions: [],
})
