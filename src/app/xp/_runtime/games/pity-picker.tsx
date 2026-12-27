'use client'

import { useState } from 'react'
import { freshSeed, PityPicker } from '@kxb/pity-picker'

/**
 * Pity Picker, wearing the platform's frame contract.
 *
 * It takes none of what the frame offers, Pity Golf's argument again: one
 * player, a maze grown on this machine, and the score on the screen. Each
 * mount grows a fresh maze - the seed is drawn here, in the browser, which is
 * fine because a frame never renders on the server - and the game keeps its
 * hands off the room's address bar. Also playable on its own, with shareable
 * maze codes, at `/experiment/pity-picker`.
 */
export function PityPickerFrame() {
  const [seed] = useState(freshSeed)
  return <PityPicker seed={seed} ownsAddress={false} />
}
