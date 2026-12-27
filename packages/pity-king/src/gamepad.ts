import type { Sheet } from '@kxb/gamepad'

export const PAD: Sheet = {
  game: 'pity-king',
  title: 'Pity King',
  sticks: { move: { says: 'Run and climb', keys: 'arrows' } },
  actions: [{ says: 'Jump', on: 'a', key: 'Space' }],
}
