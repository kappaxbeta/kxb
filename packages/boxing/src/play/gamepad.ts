import type { Sheet } from '@kxb/gamepad'
import type { BoxingWords } from './words'

/**
 * Four punches on the four buttons under one thumb, and the guard under a
 * finger that is never needed for anything else: it has to go up while the
 * thumb is still coming off a punch.
 */
export const padSheet = (words: BoxingWords['keys']): Sheet => ({
  game: 'boxing',
  title: 'Boxing',
  sticks: {
    move: { says: `${words.move}, ↓ ${words.slip}`, keys: ['', 'KeyS', 'KeyA', 'KeyD'], ways: 4 },
    look: { says: words.dash, keys: ['', '', 'KeyQ', 'KeyE'], ways: 4 },
  },
  actions: [
    { says: words.jab, on: 'x', key: 'KeyJ' },
    { says: words.cross, on: 'y', key: 'KeyK' },
    { says: words.hook, on: 'a', key: 'KeyL' },
    { says: words.uppercut, on: 'b', key: 'KeyI' },
    { says: words.overhand, on: 'rb', key: 'KeyO' },
    { says: words.guard, on: 'rt', key: 'Space' },
    { says: words.parry, on: 'lt', key: 'KeyF' },
    { says: `${words.dash} ←`, on: 'ls', key: 'KeyQ' },
    { says: `${words.dash} →`, on: 'rs', key: 'KeyE' },
  ],
})
