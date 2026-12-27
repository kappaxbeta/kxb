import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'
import { freshSeed, PityKing, seedFromCode } from '@kxb/pity-king'

export const metadata: Metadata = {
  title: 'Pity King',
  description: 'Climb a hologram tower while a king made of light rolls rings at you. Fall enough and the king feels sorry for you.',
  // An experiment, like the rest of /experiment: not something to land on from a search.
  robots: { index: false, follow: false },
  // Its own title and line when the link is shared. The picture is
  // ./opengraph-image.tsx, by file convention.
  openGraph: {
    title: 'Pity King',
    description: 'A hologram tower, rings rolling down it, flat or in 3D. Fall enough and the king feels sorry for you.',
  },
  twitter: { card: 'summary_large_image' },
}

/**
 * Somewhere to climb.
 *
 * The seed is decided here, on the server, so the tower code the cover shows
 * is the same in the first HTML and after hydration - Pity Golf's reasoning
 * exactly. `?towers=K3F9Q` replays towers somebody sent you; without it, every
 * visit grows three new ones. `?look=2d` starts flat. `h-dvh` so a phone's
 * collapsing toolbar does not push the touch pad off the glass.
 */
export default async function PityKingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const query = await searchParams
  const code = typeof query.towers === 'string' ? query.towers : null
  return (
    <main className="h-dvh w-full overflow-hidden bg-black">
      <PityKing seed={code ? seedFromCode(code) : freshSeed()} startLook={query.look === '2d' ? '2d' : '3d'} />
      <GameWayOut />
    </main>
  )
}
