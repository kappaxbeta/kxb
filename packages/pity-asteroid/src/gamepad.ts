import type { Sheet } from '@kxb/gamepad'
import { t } from './german'

/** The stick points the nose where it is pushed, and burns when it is pushed all the way: a thumb on glass does the same. An arcade stick is always pushed all the way, so there it turns the ship as the old cabinet's buttons did. */
export const padSheet = (lean: (x: number, y: number) => void, playing: () => boolean): Sheet => ({
  game: 'pity-asteroid',
  title: 'Pity Asteroid',
  playing,
  sticks: { move: { says: t('Point the ship, push further to burn'), takes: lean, whole: 'arrows' } },
  actions: [
    { says: t('Fire'), on: 'a', key: 'Space' },
    { says: t('Burn'), on: 'rt', key: 'ArrowUp' },
    { says: t('Warp'), on: 'b', key: 'ShiftLeft' },
  ],
})
