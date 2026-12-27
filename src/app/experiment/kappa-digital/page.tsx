import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'
import { Alone } from './alone'

const TITLE = 'Kappa Digital'
const LINE = 'A small vaporwave village on a bending digital world. Plant it, build it, sculpt it, dance in the cellar, fight your neighbours with cards, and let friends in with a code.'

export const metadata: Metadata = {
  title: TITLE,
  description: LINE,
  // An experiment, like the rest of /experiment: not something to land on from a search.
  robots: { index: false, follow: false },
  // The picture is ./opengraph-image.tsx, by file convention.
  openGraph: { title: TITLE, description: LINE },
  twitter: { card: 'summary_large_image' },
}

/** The island on the cover is decided on the server, so the first HTML and the hydrated page agree about which. */
const anyIsland = () => Math.floor(Math.random() * 0xffffffff) + 1

export default async function KappaDigitalPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { visit } = await searchParams
  return (
    <main className="h-dvh w-full overflow-hidden bg-[#8f8bff]">
      <Alone seed={anyIsland()} visit={typeof visit === 'string' && visit.length <= 24 ? visit : undefined} />
      <GameWayOut />
    </main>
  )
}
