import type { Sheet } from '@kxb/gamepad'
import type { Desk } from './desk'
import { t } from '../german'

export const padSheet = (desk: Desk): Sheet => ({
  game: 'kappa-jungle-run',
  title: 'Kappa Jungle Run',
  playing: () => desk.read().screen === 'run' && !desk.read().paused,
  // As far as it is pushed: a gap between two trunks wants less than a key gives.
  sticks: { move: { says: t('Steer'), takes: (x) => void (desk.hands.steer = x) } },
  actions: [
    { says: t('Jump, and hold to glide'), on: 'a', key: 'Space' },
    { says: t('Duck'), on: 'b', key: 'KeyS' },
    { says: t('Pause'), on: 'start', key: 'KeyP', stops: true },
  ],
})
