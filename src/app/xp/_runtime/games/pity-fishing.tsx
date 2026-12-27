'use client'

import { FishingScene } from '@kxb/pity-fishing'

/**
 * Pity Fishing, wearing the platform's frame contract.
 *
 * It takes none of it, Pity Asteroid's argument again: one player, no wire,
 * and the best score lives in the browser, so the frame is only somewhere for
 * the sea to fill. The same scene is `/experiment/pity-fishing`, where it
 * fills the page instead. The game itself is `@kxb/pity-fishing`.
 */
export function PityFishingFrame() {
  return <FishingScene />
}
