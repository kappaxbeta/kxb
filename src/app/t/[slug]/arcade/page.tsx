import type { Metadata } from 'next'
import { ArcadeTop } from '@/app/arcade/top'
import { Arcade } from '@/app/arcade/wall'
import { browseDict } from '@/app/i18n/browse'
import { readLocale } from '@/app/i18n/preference'
import { storeDict } from '@/app/i18n/store'
import { BrowseTabs, type BrowseTab } from '@/app/t/[slug]/browse/browse-tabs'
import { readShelf } from '@/domain/magazine/shelf'
import { arcadeFrom } from '@/domain/xps/arcade'
import { listXpCatalogue } from '@/domain/xps/catalogue'
import { PICKER_LIMIT, PLAYABLE_MAX } from '@/domain/xps/playable'
import { projectsOpen, requireFeature, requireTenant, writeBlockedReason, xpOpen } from '@/lib/tenant'
import { MagazineSection } from './magazine-section'
import { ShelfFollow } from './shelf-follow'

/**
 * The Arcade from inside a space: every way to have a game, on one page.
 *
 * Press one and play it as yourself, keep it in the space's magazine, or find
 * the next one in the store. What the space builds is the other page, the
 * Thingiverse at `/browse`.
 */
export async function generateMetadata(): Promise<Metadata> {
  return { title: storeDict(await readLocale()).arcade.title }
}

export const dynamic = 'force-dynamic'

export default async function SpaceArcadePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  /**
   * The store's page: how many times "load more" was pressed. A count rather
   * than a limit, so the address bar cannot ask for a number of rows that is
   * not a step. See `LoadMore` for why it is a link.
   */
  searchParams: Promise<{ more?: string }>
}) {
  const { slug } = await params
  // Anything that is not a whole number is the first page, not an error.
  const pages = Math.max(0, Math.floor(Number((await searchParams).more) || 0))
  const limit = Math.min(PLAYABLE_MAX, PICKER_LIMIT * (pages + 1))

  const context = await requireTenant(slug)
  requireFeature(context, 'worlds')
  const { supabase, tenant } = context

  const locale = await readLocale()
  const [catalogue, shelf] = await Promise.all([
    listXpCatalogue(supabase, locale),
    // Both halves out of one call, and none for a space with nowhere to put a
    // level: it still plays the wall, and has no shelf to show.
    projectsOpen(context) ? readShelf(supabase, tenant.id, xpOpen(context), limit, locale) : null,
  ])

  const t = browseDict(locale)
  const words = storeDict(locale)
  const blocked = writeBlockedReason(context)
  const games = arcadeFrom(catalogue)
  // In the space, where you are you - unless this space has no levels of its
  // own to open, and then on the shop front, where the same game still plays.
  const playAt = (id: string) => (xpOpen(context) ? `/t/${slug}/play/${id}` : `/browse/xp/${id}/play`)

  const tabs: BrowseTab[] = [
    {
      id: 'games',
      label: words.arcade.title,
      count: games.length,
      panel: <Arcade games={games} playAt={playAt} t={words} />,
    },
  ]
  if (shelf) {
    const rows = { slug, inMagazine: shelf.inMagazine, catalogue: shelf.catalogue, blocked }
    tabs.push(
      {
        id: 'magazine',
        label: t.tabs.magazine,
        count: shelf.inMagazine.length,
        panel: (
          <section aria-label={t.tabs.magazine}>
            <p className="mb-4 max-w-[62ch] text-xs text-ink-muted">{t.magazineBody}</p>
            <ShelfFollow slug={slug} following={shelf.follow} stale={shelf.inMagazine.filter((row) => row.update).length} />
            <MagazineSection {...rows} show="shelf" />
          </section>
        ),
      },
      {
        id: 'store',
        label: t.tabs.store,
        count: shelf.catalogue.length,
        panel: (
          <section aria-label={t.tabs.store}>
            <p className="mb-4 max-w-[62ch] text-xs text-ink-muted">{t.storeBody}</p>
            <MagazineSection
              {...rows}
              show="catalogue"
              more={shelf.hidden > 0 && limit < PLAYABLE_MAX ? `/t/${slug}/arcade?more=${pages + 1}` : null}
            />
          </section>
        ),
      },
    )
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-8">
      <ArcadeTop catalogue={catalogue} playAt={playAt} locale={locale} t={words} />
      {tabs.length > 1 ? <BrowseTabs tabs={tabs} label={words.arcade.title} /> : tabs[0].panel}
    </main>
  )
}
