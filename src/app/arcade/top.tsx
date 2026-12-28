import type { StoreDict } from '@/app/i18n/store'
import type { Locale } from '@/domain/i18n/locale'
import type { XpSummary } from '@/domain/xps/catalogue'
import { spotlightFrom } from '@/domain/xps/spotlight'
import { Spotlight } from './spotlight'

/**
 * The top of the Arcade: a band of games playing themselves, and the name.
 *
 * It was a tab of Browse, which put pressing play two choices deep in a page
 * about building. The two pages that open with this - `/arcade` for anybody and
 * a space's own - differ in what is under it and in where Play goes.
 */
export function ArcadeTop({
  catalogue,
  playAt,
  locale,
  t,
}: {
  catalogue: readonly XpSummary[]
  /** Where a game is played from this page. */
  playAt: (id: string) => string
  locale: Locale
  t: StoreDict
}) {
  const spotlight = spotlightFrom(catalogue)
  return (
    <>
      {spotlight.length > 0 && (
        <Spotlight
          locale={locale}
          games={spotlight.map((game) => ({ ...game, playHref: playAt(game.id) }))}
          words={{ kicker: t.spotlight.kicker, playing: t.spotlight.playing, play: t.playIt, look: t.openIt }}
        />
      )}
      <header className="pt-6 pb-8 sm:pt-10">
        <h1 className="font-pixel text-[clamp(1.5rem,5.2vw,2.75rem)] uppercase leading-[1.18]">{t.arcade.title}</h1>
        <p className="mt-4 max-w-[62ch] text-sm leading-relaxed text-ink-muted">{t.arcade.body}</p>
      </header>
    </>
  )
}
