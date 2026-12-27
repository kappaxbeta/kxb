import type { Sheet } from '@kxb/gamepad'
import type { Words } from './words'

/** Up on the stick is nothing: a thumb pushing left would turn the piece by accident. */
const WALK = ['', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] as const

export const padSheet = (words: Words): Sheet => ({
  game: 'pity',
  title: 'Pity',
  sticks: { move: { says: words.keys.move, keys: WALK, ways: 4 } },
  arrows: 'arrows',
  actions: [
    { says: words.keys.turn, on: 'a', key: 'ArrowUp' },
    { says: `${words.keys.turn} ↺`, on: 'b', key: 'KeyZ' },
    { says: words.keys.drop, on: 'x', key: 'Space' },
    { says: words.keys.hold, on: 'y', key: 'KeyC' },
    { says: words.keys.pause, on: 'start', key: 'KeyP', stops: true },
  ],
})
