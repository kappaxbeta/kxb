import type { Sheet } from '@kxb/gamepad'
import type { Hands } from './hands'

/** The stick is the thumb on the glass, and means as much as it is pushed. */
export const padSheet = (hands: Hands): Sheet => ({
  game: 'pity-racer',
  title: 'Pity Racer',
  sticks: { move: { says: 'Steer', takes: (x) => void (hands.thumb = x || null) } },
  actions: [
    { says: 'Go', on: 'rt', key: 'ArrowUp' },
    { says: 'Go too', on: 'a', key: 'KeyW' },
    { says: 'Brake', on: 'lt', key: 'ArrowDown' },
    { says: 'Brake too', on: 'b', key: 'KeyS' },
    { says: 'Drift', on: 'rb', key: 'Space' },
    { says: 'Use what you found', on: 'x', key: 'KeyE' },
    { says: 'Use it too', on: 'lb', key: 'KeyX' },
    { says: 'Look back', on: 'y', key: 'KeyC' },
    { says: 'Pause', on: 'start', key: 'KeyP', stops: true },
  ],
})
