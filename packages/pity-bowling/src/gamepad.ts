import type { Sheet } from '@kxb/gamepad'

export const PAD: Sheet = {
  game: 'pity-bowling',
  title: 'Pity Bowling',
  sticks: { move: { says: 'Step along the line', keys: ['', '', 'ArrowLeft', 'ArrowRight'], ways: 4 }, look: { says: 'Spin', keys: ['', '', 'KeyA', 'KeyD'], ways: 4 } },
  actions: [
    { says: 'Bowl', on: 'a', key: 'Space' },
    { says: 'Spin left', on: 'lb', key: 'KeyA' },
    { says: 'Spin right', on: 'rb', key: 'KeyD' },
  ],
}
