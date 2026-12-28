'use client'

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { XpPlayer } from '@kxb/xp/host'
import { env } from '@/lib/env'
import type { Database } from '@/lib/supabase/types'
import { t } from './german'

/**
 * A pass for somebody without an account, for as long as the page is open.
 *
 * A room's topic is for people who are signed in, and a guest account is
 * somebody - see ./realtime. So whoever comes in on an invitation is given one.
 *
 * It lives in a client of its own that keeps nothing, and not in the cookie the
 * rest of the site reads. Two things would go wrong there: the whole site would
 * think this browser is signed in, and everything the visitor owns, which is
 * kept in this browser while there is no account, would move into one that
 * /api/cron/reap-guests deletes within hours.
 *
 * It is made when somebody asks to come in and never before, because an
 * anonymous user is a real row in `auth.users`.
 */
export interface Pass {
  me: XpPlayer
  client: SupabaseClient<Database>
}
let kept: Pass | null = null
let asked: Promise<Pass> | null = null

export async function visitorPass(name: string): Promise<Pass> {
  if (kept) {
    // A pass that ran out, or was swept up, is not one. Asked of the server, once a visit.
    const { data } = await kept.client.auth.getUser()
    if (data.user) return (kept = { ...kept, me: { ...kept.me, name } })
    kept = null
  }
  // Two presses are one visitor.
  asked ??= make(name).finally(() => (asked = null))
  return (kept = await asked)
}

async function make(name: string): Promise<Pass> {
  const client = createClient<Database>(env.supabaseUrl(), env.supabaseAnonKey(), {
    // A name of its own, or it would share a lock with the site's client.
    auth: { persistSession: false, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'kxb-visitor' },
  })
  const { data, error } = await client.auth.signInAnonymously()
  if (error || !data.user) throw new Error(error?.status === 429 ? t('Too many visitors from here at once. Try again in a while.') : t('The gate cannot let visitors in right now. Try again in a moment.'))
  return { me: { id: data.user.id, name }, client }
}
