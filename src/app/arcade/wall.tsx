import Link from 'next/link'
import { PadSticker } from '@/app/components/gamepad/sticker'
import type { StoreDict } from '@/app/i18n/store'
import type { ArcadeGame } from '@/domain/xps/arcade'

/**
 * The Arcade: a wall of games with a Play button on every one.
 *
 * ---------------------------------------------------------------------------
 * Cards, on a page that gave them up for a shelf
 * ---------------------------------------------------------------------------
 * `XpShelf` draws cartridges on a canvas, and there Play is behind the
 * cartridge: press it, read the panel, press again. That is right for "what is
 * this thing" and one press too many for "let me play something". A canvas
 * cannot hold a button, so the Arcade is a grid of ordinary cards, and the
 * whole picture is the button too - it is what a thumb goes for.
 *
 * One component for both Browse pages. The only thing they disagree on is where
 * Play goes: the shop front's own page, or the space's, where you are you.
 */
export function Arcade({
  games,
  playAt,
  t,
}: {
  games: readonly ArcadeGame[]
  /** Where a game is played from this page. */
  playAt: (id: string) => string
  t: StoreDict
}) {
  return (
    <ul className="grid grid-cols-1 gap-4 min-[26rem]:grid-cols-2 lg:grid-cols-3">
      {games.map((game) => (
        <li
          key={game.id}
          className="group flex flex-col overflow-hidden rounded-2xl border border-line/60 bg-surface/40 transition hover:border-accent/70"
        >
          {/* Out of the tab order and hidden from a reader: the button below is the same link, with a name. */}
          <Link
            href={playAt(game.id)}
            tabIndex={-1}
            aria-hidden
            className="relative isolate block aspect-video overflow-hidden bg-[oklch(0.06_0.02_265)]"
          >
            {game.cover ? (
              // eslint-disable-next-line @next/next/no-img-element -- our own shot, checked in; same file the shelf wears
              <img
                src={game.cover}
                alt=""
                loading="lazy"
                className="size-full object-cover transition duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <>
                <span className="neon-horizon" />
                <span className="neon-floor" />
              </>
            )}
          </Link>

          <div className="flex flex-1 flex-col p-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-pixel text-lg uppercase leading-tight">{game.name}</h3>
              {game.gamepad && <PadSticker label={t.gamepad} className="shrink-0" />}
            </div>
            {game.blurb && (
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-muted">{game.blurb}</p>
            )}
            <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-4">
              <Link
                href={playAt(game.id)}
                aria-label={`${t.playIt}: ${game.name}`}
                className="inline-flex min-h-11 items-center rounded-full bg-accent px-6 text-sm font-medium text-canvas transition hover:opacity-90"
              >
                {t.playIt}
              </Link>
              <Link
                href={`/browse/xp/${game.id}`}
                aria-label={`${t.openIt}: ${game.name}`}
                className="inline-flex min-h-11 items-center text-sm text-ink-muted transition hover:text-ink"
              >
                {t.openIt}
              </Link>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
