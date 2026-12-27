'use client'

import { useState } from 'react'
import { freshSeed, PityKing } from '@kxb/pity-king'

/**
 * Pity King, wearing the platform's frame contract.
 *
 * It takes none of what the frame offers - Pity Golf's argument again: one
 * player, three towers grown on this machine, and the card is the one on the
 * screen. Each mount grows fresh towers, the seed drawn here in the browser
 * (a frame never renders on the server), and the game keeps its hands off the
 * room's address bar. Also playable on its own, with shareable tower codes, at
 * `/experiment/pity-king`.
 */
export function PityKingFrame() {
  const [seed] = useState(freshSeed)
  return <PityKing seed={seed} ownsAddress={false} />
}
