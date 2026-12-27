'use client'

import { PityPinball } from '@kxb/pity-pinball'

/**
 * Pity Pinball, wearing the platform's frame contract.
 *
 * It takes none of what the frame offers - Pity Bowling's argument again: one
 * player at one machine, and the score is the display in the backbox. The
 * best score is kept in the browser, which is the machine it was set on.
 * Also playable on its own at `/experiment/pity-pinball`.
 */
export function PityPinballFrame() {
  return <PityPinball />
}
