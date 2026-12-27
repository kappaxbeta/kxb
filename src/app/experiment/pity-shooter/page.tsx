import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'
import { freshSeed, seedFromCode } from '@kxb/pity-shooter'
import { createClient } from '@/lib/supabase/server'
import { roomId } from '@/lib/xp-rooms'
import { Together } from './together'

const TITLE = 'Pity Shooter'
const LINE = 'A neon arena on an island grown from a code. Fight bots or friends. Lose enough and it feels sorry for you.'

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
 * Somewhere to shoot at things.
 *
 * `?island=K3F9Q` is the island somebody sent you; without it, every visit
 * grows a new one. The seed is decided here on the server, so the first HTML
 * and the hydrated page agree about which.
 *
 * `?room=` is a room to be in with other people. It needs an account, because
 * the topic it opens is only for people who are signed in; anybody else gets
 * the game on their own and is told why.
 */
export default async function PityShooterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const query = await searchParams
  const code = typeof query.island === 'string' ? query.island : null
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
