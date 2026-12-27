import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'
import { freshSeed, PityDungeon } from '@kxb/pity-dungeon'

const TITLE = 'Pity Dungeon'
const LINE = 'A roguelike in tiny rooms. Every death leaves a ghost of you that helps on the next run, so your tenth try has nine useless friends in it.'

export const metadata: Metadata = {
  title: TITLE,
  description: LINE,
  // An experiment, like the rest of /experiment: not something to land on from a search.
  robots: { index: false, follow: false },
  // The picture is ./opengraph-image.tsx, by file convention.
  openGraph: { title: TITLE, description: LINE },
  twitter: { card: 'summary_large_image' },
}

/** `h-dvh` so a phone's collapsing toolbar does not push WAIT under the bottom edge. */
export default function PityDungeonPage() {
  return (
    <main className="h-dvh w-full overflow-hidden bg-black">
      <PityDungeon seed={freshSeed()} />
      <GameWayOut />
    </main>
  )
}
