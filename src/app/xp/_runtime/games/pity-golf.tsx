'use client'

import { useState } from 'react'
import { freshSeed, PityGolf } from '@kxb/pity-golf'

/**
 * Pity Golf, wearing the platform's frame contract.
 *
 * It takes none of what the frame offers, Pity Bowling's argument again: one
 * player, nine holes grown on this machine, and the card is the one on the
 * screen. Each mount grows a fresh course - the seed is drawn here, in the
 * browser, which is fine because a frame never renders on the server - and the
 * game keeps its hands off the room's address bar. Also playable on its own,
 * with shareable course codes, at `/experiment/pity-golf`.
 */
export function PityGolfFrame() {
  const [seed] = useState(freshSeed)
  return <PityGolf seed={seed} ownsAddress={false} />
}
