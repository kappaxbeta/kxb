import type { Sheet } from '@kxb/gamepad'

/** One button, like everything else about this game. The trigger is a second one for whoever thinks a rod has a trigger. */
export const PAD: Sheet = {
  game: 'pity-fishing',
  title: 'Pity Fishing',
  arrows: false,
  actions: [
    { says: 'Cast, hook, and hold to reel in', on: 'a', key: 'Space' },
    { says: 'The same, on the trigger', on: 'rt', key: 'KeyJ' },
  ],
}
