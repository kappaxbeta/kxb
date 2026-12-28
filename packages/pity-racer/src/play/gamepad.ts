import type { Sheet } from '@kxb/gamepad'
import { t } from '../german'
import type { Hands } from './hands'

/** The stick is the thumb on the glass, and means as much as it is pushed. */
export const padSheet = (hands: Hands): Sheet => ({
  game: 'pity-racer',
  title: 'Pity Racer',
  sticks: { move: { says: t('Steer'), takes: (x) => void (hands.thumb = x || null) } },
  actions: [
    { says: t('Go'), on: 'rt', key: 'ArrowUp' },
    { says: t('Go too'), on: 'a', key: 'KeyW' },
    { says: t('Brake'), on: 'lt', key: 'ArrowDown' },
    { says: t('Brake too'), on: 'b', key: 'KeyS' },
    { says: t('Drift'), on: 'rb', key: 'Space' },
    { says: t('Use what you found'), on: 'x', key: 'KeyE' },
    { says: t('Use it too'), on: 'lb', key: 'KeyX' },
    { says: t('Look back'), on: 'y', key: 'KeyC' },
    { says: t('Pause'), on: 'start', key: 'KeyP', stops: true },
  ],
})
