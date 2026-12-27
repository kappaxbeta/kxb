'use client'

import { BowlingScene } from '@kxb/pity-bowling-2d'

/**
 * Pity Bowling 2D, wearing the platform's frame contract.
 *
 * It takes none of it. One player, no wire, nothing kept: the whole game is a
 * canvas and a scoresheet that lives as long as the tab, so the frame is only
 * somewhere for it to fill. The same scene is `/experiment/bowling`, where it
 * fills the page instead. The game itself is `@kxb/pity-bowling-2d`.
 */
export function PityBowling2dFrame() {
  return <BowlingScene />
}
