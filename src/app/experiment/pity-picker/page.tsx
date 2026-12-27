import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'
import { freshSeed, PityPicker, seedFromCode } from '@kxb/pity-picker'

export const metadata: Metadata = {
  title: 'Pity Picker',
  description: 'A holographic maze, a prism that picks it clean, and four glitches who feel worse every time they catch you.',
  // An experiment, like the rest of /experiment: not something to land on from a search.
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Pity Picker',
    description: 'Hyperwave maze chase, a new maze every round. Get caught and the glitches feel sorry for you.',
  },
  twitter: { card: 'summary_large_image' },
}

/**
 * Somewhere to pick.
 *
 * The seed is decided here, on the server, so the maze code the cover shows is
 * the same in the first HTML and after hydration - pity golf's reason exactly.
 * `?maze=K3F9Q` replays a maze somebody sent you; without it, every visit grows
 * a new one. `h-dvh` so a phone's collapsing toolbar does not push the HUD off
 * the glass.
 */
export default async function PityPickerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const query = await searchParams
  const code = typeof query.maze === 'string' ? query.maze : null
  return (
    <main className="h-dvh w-full overflow-hidden bg-black">
      <PityPicker seed={code ? seedFromCode(code) : freshSeed()} />
      <GameWayOut />
    </main>
  )
}
