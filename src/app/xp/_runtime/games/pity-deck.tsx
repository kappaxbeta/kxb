'use client'

import { PityDeck } from '@kxb/pity-deck'

/**
 * Pity Deck, wearing the platform's frame contract.
 *
 * It takes none of it, Pity Asteroid's argument again: one player, no wire,
 * and the run is kept in the browser, so the frame is only somewhere for the
 * table to stand. The same scene is `/experiment/pity-deck`, where it fills
 * the page instead. The game itself is `@kxb/pity-deck`.
 */
export function PityDeckFrame() {
  return <PityDeck />
}
