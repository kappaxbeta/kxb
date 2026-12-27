import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'

import { FishingScene } from '@kxb/pity-fishing'

export const metadata: Metadata = {
  title: 'Pity Fishing',
  description: 'One button, a neon pier and a vaporwave sunset. Lose a fish and the others feel sorry for you.',
  // An experiment, like the rest of /experiment: not something to land on from a search.
  robots: { index: false, follow: false },
  // Its own title and line when the link is shared. The picture is
  // ./opengraph-image.tsx, by file convention.
  openGraph: {
    title: 'Pity Fishing',
    description: 'A neon pier and a vaporwave sunset. Lose enough fish and they jump in by themselves.',
  },
  twitter: { card: 'summary_large_image' },
}

/**
 * Somewhere to be pitied by a koi.
 *
 * The sea takes the whole screen and the pointer. `h-dvh` so a phone's
 * collapsing toolbar does not change where the bottom of the picture is.
 */
export default function PityFishingPage() {
  return (
    <main className="h-dvh w-full overflow-hidden bg-black">
      <FishingScene />
      <GameWayOut />
    </main>
  )
}
