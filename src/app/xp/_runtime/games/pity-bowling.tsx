'use client'

import { PityBowling } from '@kxb/pity-bowling'

/**
 * Pity Bowling - the 3D one, VR and all - wearing the platform's frame
 * contract.
 *
 * It takes none of what the frame offers, and that is the honest fit rather
 * than a shortcut: one player at one lane, the score is the sheet hanging over
 * the pins, and nothing about a game of bowling needs a topic, a clock or a
 * place to keep a result. The game fills whatever it is put in, so the frame is
 * just somewhere to put it. Also playable on its own at `/experiment/pity-bowling`.
 */
export function PityBowlingFrame() {
  return <PityBowling />
}
