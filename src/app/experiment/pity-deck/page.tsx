import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'

import { PityDeck } from '@kxb/pity-deck'

export const metadata: Metadata = {
  title: 'Pity Deck',
  description: 'A card battler where losing gives you better cards. Nine rivals, five hearts, one hopeless deck.',
  // An experiment, like the rest of /experiment: not something to land on from a search.
  robots: { index: false, follow: false },
  // Its own title and line when the link is shared. The picture is
  // ./opengraph-image.tsx, by file convention.
  openGraph: {
    title: 'Pity Deck',
    description: 'A card battler where losing gives you better cards.',
  },
  twitter: { card: 'summary_large_image' },
}

/**
 * Somewhere to lose on purpose.
 *
 * The table takes the whole screen. `h-dvh` so a phone's collapsing toolbar
 * does not push the hand under the bottom edge.
 */
export default function PityDeckPage() {
  return (
    <main className="h-dvh w-full overflow-hidden bg-black">
      <PityDeck />
      <GameWayOut />
    </main>
  )
}
