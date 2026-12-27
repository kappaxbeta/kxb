import type { Sheet } from '@kxb/gamepad'
import type { Desk } from './desk'

export const padSheet = (desk: Desk): Sheet => ({
  game: 'pity-huddle',
  title: 'Pity Huddle',
  playing: () => {
    const { screen, panel, solved } = desk.read()
    return screen === 'play' && panel === null && !solved
  },
  sticks: { move: { says: 'Tilt the floor', keys: 'arrows', ways: 4 } },
  actions: [
    { says: 'Take one back', on: 'b', key: 'KeyZ' },
    { says: 'Ask for pity', on: 'x', key: 'KeyH' },
    { says: 'Start this one over', on: 'y', key: 'KeyR' },
    { says: 'Menu', on: 'start', key: 'Escape', stops: true },
  ],
})
