import type { Sheet } from '@kxb/gamepad'

/** Both shoulders on each side are a flipper, as they are the sides of a cabinet. */
export const PAD: Sheet = {
  game: 'pity-pinball',
  title: 'Pity Pinball',
  arrows: 'arrows',
  actions: [
    { says: 'Left flipper', on: 'lb', key: 'ShiftLeft' },
    { says: 'Right flipper', on: 'rb', key: 'ShiftRight' },
    { says: 'Left flipper too', on: 'lt', key: 'KeyZ' },
    { says: 'Right flipper too', on: 'rt', key: 'KeyM' },
    { says: 'Pull the plunger, let go to launch', on: 'a', key: 'Space' },
  ],
}
