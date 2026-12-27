import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'
import { KappaJungleRun } from '@kxb/kappa-jungle-run'

const TITLE = 'Kappa Jungle Run'
const LINE = 'Pick a colour of Kappa the dragon and run a jungle parkour that grows as you go. Catch aura balls and see how far you get.'

export const metadata: Metadata = {
  title: TITLE,
  description: LINE,
  // An experiment, like the rest of /experiment: not something to land on from a search.
  robots: { index: false, follow: false },
  // The picture is ./opengraph-image.tsx, by file convention.
  openGraph: { title: TITLE, description: LINE },
  twitter: { card: 'summary_large_image' },
}

/**
 * The jungle, on a page of its own.
 *
 * `h-dvh` so a phone's collapsing toolbar does not change where the bottom of
 * the picture is, which is where the thumb is.
 */
export default function KappaJungleRunPage() {
  return (
    <main className="h-dvh w-full overflow-hidden bg-[#2f6a4a]">
      <KappaJungleRun />
      <GameWayOut />
    </main>
  )
}
