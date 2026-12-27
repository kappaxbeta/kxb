import type { Sheet } from '@kxb/gamepad'

/** Aiming is on buttons as well as the second stick, because a joystick has no second stick. */
export const PAD: Sheet = {
  game: 'pity-bowling-2d',
  title: 'Pity Bowling 2D',
  sticks: { move: { says: 'Step along the line', keys: 'arrows' }, look: { says: 'Aim', keys: ['', '', 'KeyA', 'KeyD'], ways: 4 } },
  actions: [
    { says: 'Hold for power, let go to bowl', on: 'a', key: 'Space' },
    { says: 'Aim left', on: 'x', key: 'KeyA' },
    { says: 'Aim right', on: 'b', key: 'KeyD' },
    { says: 'Spin left', on: 'lb', key: 'KeyQ' },
    { says: 'Spin right', on: 'rb', key: 'KeyE' },
  ],
}
