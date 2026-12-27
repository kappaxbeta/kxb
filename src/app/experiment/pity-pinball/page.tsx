import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'
import { PityPinball } from '@kxb/pity-pinball'

export const metadata: Metadata = {
  title: 'Pity Pinball',
  description: 'A holographic hyperwave pinball machine. Drain enough and the machine feels sorry for you.',
  // An experiment, like the rest of /experiment: not something to land on from a search.
  robots: { index: false, follow: false },
  // Its own title and line when the link is shared - otherwise the root layout's
  // are inherited. The picture is ./opengraph-image.tsx, by file convention.
  openGraph: {
    title: 'Pity Pinball',
    description: 'Holographic hyperwave pinball in the browser. Drain enough and the machine feels sorry for you.',
  },
  twitter: { card: 'summary_large_image' },
}

/**
 * Somewhere to play. `h-dvh` so a phone's collapsing toolbar does not push
 * the HUD off the glass.
 */
export default function PityPinballPage() {
  return (
    <main className="h-dvh w-full overflow-hidden bg-black">
      <PityPinball />
      <GameWayOut />
    </main>
  )
}
