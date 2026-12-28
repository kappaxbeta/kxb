import type { Sheet } from '@kxb/gamepad'
import { t } from '../german'

/** The cards are buttons, so the stick goes from card to card. What is left are the two things worth a button of their own. */
export const padSheet = (): Sheet => ({
  game: 'pity-deck',
  title: 'Pity Deck',
  actions: [
    { says: t('End the turn'), on: 'y', key: 'KeyE' },
    { says: t('Look through your deck'), on: 'x', key: 'KeyD' },
  ],
})
