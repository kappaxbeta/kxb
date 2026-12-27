import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'

import { AsteroidScene } from '@kxb/pity-asteroid'

export const metadata: Metadata = {
  title: 'Pity Asteroid',
  description: 'Neon rocks over a vaporwave sun, in 2D. Lose a ship and the rocks feel sorry for you.',
  // An experiment, like the rest of /experiment: not something to land on from a search.
  robots: { index: false, follow: false },
  // Its own title and line when the link is shared. The picture is
  // ./opengraph-image.tsx, by file convention.
  openGraph: {
    title: 'Pity Asteroid',
    description: 'Neon rocks over a vaporwave sun. Lose a ship and they steer around you.',
  },
  twitter: { card: 'summary_large_image' },
}

/**
 * Somewhere to be pitied by gravel.
 *
 * The field takes the whole screen and the pointer. `h-dvh` so a phone's
 * collapsing toolbar does not change where the bottom edge comes back round.
 */
export default function PityAsteroidPage() {
  return (
    <main className="h-dvh w-full overflow-hidden bg-black">
      <AsteroidScene />
      <GameWayOut />
    </main>
  )
}
