import type { Metadata } from 'next'
import { readLocale } from '@/app/i18n/preference'
import { notFound, redirect } from 'next/navigation'
import { GameWayOut } from '@/app/components/game-way-out'
import { XpScene } from '@/app/xp/_runtime/scene'
import { findXp, readXpDocument } from '@/domain/xps/catalogue'
import { playableByAnyone } from '@/domain/xps/solo'
import { createClient } from '@/lib/supabase/server'

/**
 * Play a level, straight from the shop front. No account, no space.
 *
 * Browse has always said nothing on it needs an account, and its Play button
 * led to the operators' workbench: a login for a stranger, a missing page for a
 * member. This is where it goes now, for every level one person can play with
 * nothing behind it (`playableByAnyone`). One that needs company, or a name, or
 * somewhere to keep things, goes back to its own page, which says so.
 *
 * Nobody is signed in as far as the level knows, even when somebody is: this is
 * the same game for whoever opens it. Being *you* in a level is what a space's
 * own `/t/<slug>/play/<ref>` is for.
 */

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const xp = await findXp((await params).id, await createClient(), await readLocale())
  return {
    title: xp?.name ?? 'XP',
    ...(xp?.blurb ? { description: xp.blurb } : {}),
    // The page about the game is the one to land on from a search.
    robots: { index: false, follow: true },
    ...(xp?.cover ? { openGraph: { title: xp.name, images: [{ url: xp.cover }] } } : {}),
  }
}

export default async function PublicPlayPage({ params }: Params) {
  const { id } = await params
  const supabase = await createClient()
  // With the client, so a level an operator took off the shelf is not playable by its address either.
  const [xp, document] = await Promise.all([findXp(id, supabase), readXpDocument(id, supabase)])
  if (!xp || !document) notFound()
  if (!playableByAnyone(document)) redirect(`/browse/xp/${xp.id}`)

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <XpScene xp={document} />
      <GameWayOut />
    </main>
  )
}
