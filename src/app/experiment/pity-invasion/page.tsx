import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'

import { InvasionScene } from '@kxb/pity-invasion'

export const metadata: Metadata = {
  title: 'Pity Invasion',
  description: 'A holographic hyperwave invasion in 2D. Lose a ship and the invaders feel sorry for you.',
  // An experiment, like the rest of /experiment: not something to land on from a search.
  robots: { index: false, follow: false },
  // Its own title and line when the link is shared. The picture is
  // ./opengraph-image.tsx, by file convention.
  openGraph: {
    title: 'Pity Invasion',
    description: 'Holographic aliens over a hyperwave sun. Lose a ship and they feel sorry for you.',
  },
  twitter: { card: 'summary_large_image' },
}

/**
 * Somewhere to be invaded.
 *
 * The board takes the whole screen and the pointer. `h-dvh` so a phone's
 * collapsing toolbar does not push the cannon off the glass.
 */
export default function PityInvasionPage() {
  return (
    <main className="h-dvh w-full overflow-hidden bg-black">
      <InvasionScene />
      <GameWayOut />
    </main>
  )
}
