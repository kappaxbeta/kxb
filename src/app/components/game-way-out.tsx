import { GameLatch } from '@/app/components/game-latch'
import { readLocale } from '@/app/i18n/preference'
import { storeDict } from '@/app/i18n/store'
import { landingPath } from '@/domain/tenants/last-space'
import { createClient, getUser } from '@/lib/supabase/server'

/**
 * The latch, knowing who is asking.
 *
 * One line on any page that is only a game. "Back to your space" is the same
 * answer the front page and the picker give (`landingPath`), so it cannot send
 * a guest somewhere a guest may not go.
 */
export async function GameWayOut() {
  const user = await getUser()
  const [locale, home] = await Promise.all([
    readLocale(),
    user ? createClient().then((supabase) => landingPath(supabase, user)) : null,
  ])
  return <GameLatch home={home} t={storeDict(locale).latch} />
}
