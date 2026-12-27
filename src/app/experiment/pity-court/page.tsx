import type { Metadata } from 'next'
import { GameWayOut } from '@/app/components/game-way-out'
import { freshSeed } from '@kxb/pity-court'
import { createClient } from '@/lib/supabase/server'
import { roomId } from '@/lib/xp-rooms'
import { Together } from './together'

const TITLE = 'Pity Court'
const LINE = 'A party game for three to eight. One of you is charged with something silly, everybody writes an excuse, and the room votes. Lose and you get a sympathy card.'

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
 * topic it opens is only for people who are signed in.
 */
export default async function PityCourtPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams
  const room = roomId(typeof query.room === 'string' ? query.room : null)
  const me = await whoAmI()
  return (
    <main className="h-dvh w-full overflow-hidden bg-black">
      <Together seed={freshSeed()} me={me} room={room} />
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
