'use client'

import type { XpHost, XpPlayer } from '@kxb/xp/host'
import { localHost } from './local'
import { realtimeNetwork } from './realtime'
import { gameSaves, whoIsHere } from './saves'
import { visitorPass, type Pass } from './visitor'
import { t } from './german'

/**
 * A host for a game somebody keeps, rather than one they happen to be in.
 *
 * No room is needed and none is made up. The rule in `../_runtime/framed.tsx`
 * is that a level's id must never become a topic, because it is not a secret;
 * here a topic is only ever the id of a save two people hold, which is a secret
 * the database hands to exactly those two. Nobody signed in means no wire: a
 * room's topic is for people with an account. Somebody who was invited may ask
 * for a pass instead (`identity.guest`), which lasts as long as the page does.
 */
export function personalHost(game: string): XpHost {
  const base = localHost()
  let me: XpPlayer | null = null
  let pass: Pass | null = null
  const current = async () => (me ??= await whoIsHere())
  return {
    ...base,
    identity: {
      current,
      // Only for whoever is nobody yet: an account is never swapped for a pass.
      guest: async (name) => (await current()) ?? (pass = await visitorPass(name)).me,
    },
    network: {
      ...base.network,
      async join(topic) {
        const who = await current()
        if (!who && pass) return realtimeNetwork(pass.me, pass.client).join(topic)
        if (!who) throw new Error(t('Sign in to play with somebody else.'))
        return realtimeNetwork(who).join(topic)
      },
    },
    saves: gameSaves(game),
  }
}
