import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'
import { freshSeed, seedOf } from '@kxb/pity-heist'
import { createClient } from '@/lib/supabase/server'
import { roomId } from '@/lib/xp-rooms'
import { Together } from './together'

const TITLE = 'Pity Heist'
const LINE = 'Rob a neon museum with one to three friends. One sees the guards, one opens the doors, one carries. Get caught and you get a biscuit.'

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
 * `?room=` is a room to be in with the others. It needs an account, because the
 * topic it opens is only for people who are signed in. `?night=K3F9Q` is the
 * night to begin with, for whoever wants to rob the same museum again.
 */
export default async function PityHeistPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams
  const night = typeof query.night === 'string' ? query.night : null
  const room = roomId(typeof query.room === 'string' ? query.room : null)
  const me = await whoAmI()
  return (
    <main className="h-dvh w-full overflow-hidden bg-black">
      <Together seed={night ? seedOf(night) : freshSeed()} me={me} room={room} />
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
