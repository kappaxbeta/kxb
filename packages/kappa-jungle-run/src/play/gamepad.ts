import type { Sheet } from '@kxb/gamepad'
import type { Desk } from './desk'

export const padSheet = (desk: Desk): Sheet => ({
  game: 'kappa-jungle-run',
  title: 'Kappa Jungle Run',
  playing: () => desk.read().screen === 'run' && !desk.read().paused,
  // As far as it is pushed: a gap between two trunks wants less than a key gives.
  sticks: { move: { says: 'Steer', takes: (x) => void (desk.hands.steer = x) } },
  actions: [
    { says: 'Jump, and hold to glide', on: 'a', key: 'Space' },
    { says: 'Duck', on: 'b', key: 'KeyS' },
    { says: 'Pause', on: 'start', key: 'KeyP', stops: true },
  ],
})
