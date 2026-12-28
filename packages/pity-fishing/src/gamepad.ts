import type { Sheet } from '@kxb/gamepad'
import { t } from './german'

/** One button, like everything else about this game. The trigger is a second one for whoever thinks a rod has a trigger. */
export const padSheet = (): Sheet => ({
  game: 'pity-fishing',
  title: 'Pity Fishing',
  arrows: false,
  actions: [
    { says: t('Cast, hook, and hold to reel in'), on: 'a', key: 'Space' },
    { says: t('The same, on the trigger'), on: 'rt', key: 'KeyJ' },
  ],
})
