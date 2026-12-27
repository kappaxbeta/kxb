'use client'

import { useState } from 'react'
import { freshSeed, PityDungeon } from '@kxb/pity-dungeon'

/**
 * Pity Dungeon, wearing the platform's frame contract.
 *
 * It takes none of it, Pity Deck's argument again: one player, no wire, and
 * both the run and the ghosts are kept in the browser, so the frame is only
 * somewhere for the room to stand. The same game is `/experiment/pity-dungeon`,
 * where it fills the page instead.
 */
export function PityDungeonFrame() {
  const [seed] = useState(freshSeed)
  return <PityDungeon seed={seed} />
}
