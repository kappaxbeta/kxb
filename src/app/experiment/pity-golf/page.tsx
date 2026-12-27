import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'
import { freshSeed, PityGolf, seedFromCode } from '@kxb/pity-golf'

export const metadata: Metadata = {
  title: 'Pity Golf',
  description: 'Nine neon mini-golf holes, grown fresh every round. Miss enough and the hole feels sorry for you.',
  // An experiment, like the rest of /experiment: not something to land on from a search.
  robots: { index: false, follow: false },
  // Its own title and line when the link is shared - otherwise the root layout's
  // are inherited. The picture is ./opengraph-image.tsx, by file convention.
  openGraph: {
    title: 'Pity Golf',
    description: 'Neon mini golf, nine holes grown fresh every round. Miss enough and the hole feels sorry for you.',
  },
  twitter: { card: 'summary_large_image' },
}

/**
 * Somewhere to putt.
 *
 * The seed is decided here, on the server, so the course code the cover
 * shows is the same in the first HTML and after hydration - a seed drawn in
 * the browser would disagree with the one drawn on the server. `?course=K3F9Q`
 * replays a course somebody sent you; without it, every visit grows a new one.
 * `h-dvh` so a phone's collapsing toolbar does not push the HUD off the glass.
 */
export default async function PityGolfPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const query = await searchParams
  const code = typeof query.course === 'string' ? query.course : null
  return (
    <main className="h-dvh w-full overflow-hidden bg-black">
      <PityGolf seed={code ? seedFromCode(code) : freshSeed()} />
      <GameWayOut />
    </main>
  )
}
