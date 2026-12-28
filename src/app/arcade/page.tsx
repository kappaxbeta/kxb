import type { Metadata } from 'next'
import { MarketingShell } from '@/app/components/marketing-shell'
import { readLocale } from '@/app/i18n/preference'
import { storeDict } from '@/app/i18n/store'
import { listXpCatalogue } from '@/domain/xps/catalogue'
import { createClient } from '@/lib/supabase/server'
import { arcadeFrom } from '@/domain/xps/arcade'
import { ArcadeTop } from './top'
import { Arcade } from './wall'

/**
 * The Arcade, in the main menu: press play, no account.
 *
 * Everything that is built rather than played stayed behind on `/browse`, which
 * is called the Thingiverse now.
 */
export async function generateMetadata(): Promise<Metadata> {
  const { arcade } = storeDict(await readLocale())
  return { title: arcade.title, description: arcade.body }
}

export const dynamic = 'force-dynamic'

export default async function ArcadePage() {
  const locale = await readLocale()
  const t = storeDict(locale)
  const playAt = (id: string) => `/browse/xp/${id}/play`
  // With the client, so a game an operator took off the shelf is not on the wall.
  const catalogue = await listXpCatalogue(await createClient(), locale)
  return (
    <MarketingShell locale={locale} active="arcade">
      <ArcadeTop catalogue={catalogue} playAt={playAt} locale={locale} t={t} />
      <Arcade games={arcadeFrom(catalogue)} playAt={playAt} t={t} />
    </MarketingShell>
  )
}
