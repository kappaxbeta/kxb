import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'

import { BowlingScene } from '@kxb/pity-bowling-2d'

export const metadata: Metadata = {
  title: 'Pity Bowling 2D',
  description: 'A rainbow lane in a holographic room, with bumpers for anyone who needs them.',
  // A toy, like the canyon and the water next door. Not something anybody
  // should arrive at from a search result.
  robots: { index: false, follow: false },
}

/**
 * Somewhere to bowl.
 *
 * The game takes the whole screen and the pointer, the way the ink does: the
 * lane is the page.
 */
export default function BowlingPage() {
  return (
    <main className="h-dvh w-full overflow-hidden">
      <BowlingScene />
      <GameWayOut />
    </main>
  )
}
