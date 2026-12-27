'use client'

import type { XpSaves } from '@kxb/xp/host'
import { createClient } from '@/lib/supabase/client'
import { accountSaves } from './saves-account'
import { browserSaves } from './saves-browser'

/**
 * The `saves` port for one game: with your account when you have one, in this
 * browser when you do not.
 *
 * Asked on every call rather than once, because signing in happens in the
 * middle of a visit and because the pages a game runs on do not all know who is
 * looking: `/browse/xp/<id>/play` deliberately tells a level nobody. The
 * session is in the cookie either way, and the policies read it from there.
 */
export function gameSaves(game: string): XpSaves {
  const browser = browserSaves(game)
  const account = accountSaves(game)
  const where = async () => ((await whoIsHere()) ? account : browser)
  return {
    kept: async () => (await where()).kept(),
    list: async () => (await where()).list(),
    load: async (id) => (await where()).load(id),
    save: async (write) => (await where()).save(write),
    remove: async (id) => (await where()).remove(id),
    // Through the account's own words when there is none: they say to sign in.
    share: (id) => account.share!(id),
    join: (code) => account.join!(code),
  }
}

/** Whoever is signed in, by the name they chose. Never their address: the other player reads this. */
export async function whoIsHere(): Promise<{ id: string; name: string } | null> {
  const { data } = await createClient().auth.getSession()
  const user = data.session?.user
  if (!user) return null
  const chosen = user.user_metadata?.full_name
  return { id: user.id, name: typeof chosen === 'string' && chosen.trim() ? chosen.trim() : `Player ${user.id.slice(0, 3)}` }
}
