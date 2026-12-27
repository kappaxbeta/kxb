import type { Sheet } from '@kxb/gamepad'

export const PAD: Sheet = {
  game: 'pity-invasion',
  title: 'Pity Invasion',
  sticks: { move: { says: 'Slide', keys: ['', '', 'ArrowLeft', 'ArrowRight'], ways: 4 } },
  actions: [{ says: 'Fire', on: 'a', key: 'Space' }],
}
