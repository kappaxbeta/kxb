'use client'

import { InvasionScene } from '@kxb/pity-invasion'

/**
 * Pity Invasion, wearing the platform's frame contract.
 *
 * It takes none of it, Pity Bowling 2D's argument again: one player, no
 * wire, and the best score lives in the browser, so the frame is only
 * somewhere for the board to fill. The same scene is
 * `/experiment/pity-invasion`, where it fills the page instead. The game
 * itself is `@kxb/pity-invasion`.
 */
export function PityInvasionFrame() {
  return <InvasionScene />
}
