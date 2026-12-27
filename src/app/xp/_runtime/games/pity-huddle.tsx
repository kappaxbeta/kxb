'use client'

import { PityHuddle } from '@kxb/pity-huddle'

/**
 * Pity Huddle, wearing the platform's frame contract.
 *
 * It takes none of it, Pity Deck's argument again: one player, no wire, and
 * which puzzle somebody is at is kept in the browser, so the frame is only
 * somewhere for the room to stand. The same game is `/experiment/pity-huddle`,
 * where it fills the page instead.
 */
export function PityHuddleFrame() {
  return <PityHuddle />
}
