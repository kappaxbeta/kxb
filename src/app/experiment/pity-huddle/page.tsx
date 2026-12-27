import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'
import { PityHuddle } from '@kxb/pity-huddle'

const TITLE = 'Pity Huddle'
const LINE = 'A puzzle that never runs out. Tilt the room, everybody in it slides at once, and whoever touches holds on. It is solved when nobody is left alone.'

export const metadata: Metadata = {
  title: TITLE,
  description: LINE,
  // An experiment, like the rest of /experiment: not something to land on from a search.
  robots: { index: false, follow: false },
  // The picture is ./opengraph-image.tsx, by file convention.
  openGraph: { title: TITLE, description: LINE },
  twitter: { card: 'summary_large_image' },
}

/** `h-dvh` so a phone's collapsing toolbar does not push the buttons under the bottom edge. */
export default function PityHuddlePage() {
  return (
    <main className="h-dvh w-full overflow-hidden bg-black">
      <PityHuddle />
      <GameWayOut />
    </main>
  )
}
