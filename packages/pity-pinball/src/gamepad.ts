import type { Sheet } from '@kxb/gamepad'
import { t } from './german'

/** Both shoulders on each side are a flipper, as they are the sides of a cabinet. */
export const padSheet = (): Sheet => ({
  game: 'pity-pinball',
  title: 'Pity Pinball',
  arrows: 'arrows',
  actions: [
    { says: t('Left flipper'), on: 'lb', key: 'ShiftLeft' },
    { says: t('Right flipper'), on: 'rb', key: 'ShiftRight' },
    { says: t('Left flipper too'), on: 'lt', key: 'KeyZ' },
    { says: t('Right flipper too'), on: 'rt', key: 'KeyM' },
    { says: t('Pull the plunger, let go to launch'), on: 'a', key: 'Space' },
  ],
})
