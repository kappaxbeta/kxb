import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'
import { freshSeed } from '@kxb/pity-empire'
import { Alone } from './alone'

const TITLE = 'Pity Empire'
const LINE = 'A neon stronghold to build, tax and defend, on planets you fly between and take. One player or two on the same save, against lords who feel terrible about beating you.'

export const metadata: Metadata = {
  title: TITLE,
  description: LINE,
  // An experiment, like the rest of /experiment: not something to land on from a search.
  robots: { index: false, follow: false },
  // The picture is ./opengraph-image.tsx, by file convention.
  openGraph: { title: TITLE, description: LINE },
  twitter: { card: 'summary_large_image' },
}

/** The galaxy on the cover is decided on the server, so the first HTML and the hydrated page agree about which. */
export default async function PityEmpirePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Read so that the page is drawn per visit: built once, everybody would get the same galaxy.
  await searchParams
  return (
    <main className="h-dvh w-full overflow-hidden bg-black">
      <Alone seed={freshSeed()} />
      <GameWayOut />
    </main>
  )
}
