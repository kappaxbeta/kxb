import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'
import { PityBowling } from '@kxb/pity-bowling'

export const metadata: Metadata = {
  title: 'Pity Bowling',
  description: 'Ten-pin on a rainbow lane in a holographic void. Throw a gutter ball and the lane feels sorry for you.',
  // An experiment, like the rest of /experiment: not something to land on from a search.
  robots: { index: false, follow: false },
}

/**
 * Somewhere to bowl.
 *
 * The game fills its parent, so the page's whole job is to be the full
 * screen - `h-dvh` rather than `h-screen` so a phone's collapsing toolbar does
 * not push the HUD's bottom line off the glass. `?emulate=1` puts the WebXR
 * emulator's fake headset on localhost, for trying the VR mode without one -
 * read by the game itself, see its ./vr.
 */
export default function PityBowlingPage() {
  return (
    <main className="h-dvh w-full overflow-hidden bg-[#05020e]">
      <PityBowling />
      <GameWayOut />
    </main>
  )
}
