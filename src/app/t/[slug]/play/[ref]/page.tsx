import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SoloLevel } from '@/app/t/[slug]/play/[ref]/solo-level'
import { PlaySession } from '@/app/xp/_runtime/net/play-session'
import { readSceneIdentity } from '@/domain/guests/queries'
import { readProfileAvatar } from '@/domain/profile/avatar-queries'
import { readDisplayName } from '@/domain/profile/username-queries'
import { readLookForLevel } from '@/domain/skins/queries'
import { loadPlayableXp } from '@/domain/xps/playable'
import { requireTenant, xpOpen } from '@/lib/tenant'

export const metadata: Metadata = { title: 'XP' }

export const dynamic = 'force-dynamic'

/**
 * Play a level alone, without opening a room for it or starting a match.
 *
 * Until this, a member could only play by making something other people see: a
 * match, or a room that stands in the rail and counts against the plan. That is
 * right for a game for four and silly for a pinball table. The phone's Arcade
 * needed the third way - its first shelf is one-player games - and this is it.
 *
 * Nothing is created: no row, no place used up. `/xp/<id>` does the same for an
 * operator's workbench and stays theirs; this one is a space's, so what may be
 * opened is what this space may play (`loadPlayableXp`), and the body is the one
 * you wear here. Which levels are worth offering is `playableAlone`; a link to
 * one that needs company still opens, and the runtime says what is missing.
 */
export default async function SoloPlayPage({
  params,
}: {
  params: Promise<{ slug: string; ref: string }>
}) {
  const { slug, ref } = await params
  const context = await requireTenant(slug, { guests: true })
  if (!xpOpen(context)) notFound()

  const { supabase, tenant, user } = context
  const document = await loadPlayableXp(supabase, tenant.id, ref)
  if (!document) notFound()

  const [avatar, name, body] = await Promise.all([
    readProfileAvatar(supabase, user.id),
    readDisplayName(supabase, user.id),
    readLookForLevel(supabase, user.id, document.player.wears, tenant.id),
  ])
  const identity = await readSceneIdentity(supabase, tenant.id, user.id, { name, avatar })

  return (
    <>
      <PlaySession xpRef={ref} />
      <SoloLevel
        slug={slug}
        xp={document}
        me={{ id: user.id, name: identity.name }}
        avatar={body ?? identity.avatar}
      />
    </>
  )
}
