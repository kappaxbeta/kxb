import type { Sheet } from '@kxb/gamepad'

/** The stick points the nose where it is pushed, and burns when it is pushed all the way: a thumb on glass does the same. An arcade stick is always pushed all the way, so there it turns the ship as the old cabinet's buttons did. */
export const padSheet = (lean: (x: number, y: number) => void, playing: () => boolean): Sheet => ({
  game: 'pity-asteroid',
  title: 'Pity Asteroid',
  playing,
  sticks: { move: { says: 'Point the ship, push further to burn', takes: lean, whole: 'arrows' } },
  actions: [
    { says: 'Fire', on: 'a', key: 'Space' },
    { says: 'Burn', on: 'rt', key: 'ArrowUp' },
    { says: 'Warp', on: 'b', key: 'ShiftLeft' },
  ],
})
