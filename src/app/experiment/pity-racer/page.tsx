import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'
import { freshSeed, seedFromCode } from '@kxb/pity-racer'
import { createClient } from '@/lib/supabase/server'
import { roomId } from '@/lib/xp-rooms'
import { Together } from './together'

const TITLE = 'Pity Racer'
const LINE = 'A neon kart race with loopings, on courses grown from a code. Race bots or friends. The further back you are, the better your boxes.'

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
 * Somewhere to drive upside down.
 *
 * `?course=K3F9Q` is the course somebody sent you; without it, every visit
 * grows a new one. The seed is decided here on the server, so the first HTML
 * and the hydrated page agree about which.
 *
 * `?room=` is a room to race other people in. It needs an account, because the
 * topic it opens is only for people who are signed in; anybody else gets the
 * game on their own and is told why.
 */
export default async function PityRacerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const query = await searchParams
  const code = typeof query.course === 'string' ? query.course : null
  const room = roomId(typeof query.room === 'string' ? query.room : null)
  const me = await whoAmI()
  return (
    <main className="h-dvh w-full overflow-hidden bg-black">
      <Together seed={code ? seedFromCode(code) : freshSeed()} me={me} room={room} />
      <GameWayOut />
    </main>
  )
}

/** Whoever is signed in, by the name they chose. Never their address: everybody in the room can read this. */
async function whoAmI(): Promise<{ id: string; name: string } | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  const chosen = user.user_metadata?.full_name
  return { id: user.id, name: typeof chosen === 'string' && chosen.trim() ? chosen.trim() : `PLAYER ${user.id.slice(0, 3)}` }
}
