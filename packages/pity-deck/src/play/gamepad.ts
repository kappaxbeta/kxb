import type { Sheet } from '@kxb/gamepad'

/** The cards are buttons, so the stick goes from card to card. What is left are the two things worth a button of their own. */
export const PAD: Sheet = {
  game: 'pity-deck',
  title: 'Pity Deck',
  actions: [
    { says: 'End the turn', on: 'y', key: 'KeyE' },
    { says: 'Look through your deck', on: 'x', key: 'KeyD' },
  ],
}
