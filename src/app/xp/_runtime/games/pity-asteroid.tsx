'use client'

import { AsteroidScene } from '@kxb/pity-asteroid'

/**
 * Pity Asteroid, wearing the platform's frame contract.
 *
 * It takes none of it, Pity Invasion's argument again: one player, no wire,
 * and the best score lives in the browser, so the frame is only somewhere for
 * the field to fill. The same scene is `/experiment/pity-asteroid`, where it
 * fills the page instead. The game itself is `@kxb/pity-asteroid`.
 */
export function PityAsteroidFrame() {
  return <AsteroidScene />
}
