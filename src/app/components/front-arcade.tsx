import Image from 'next/image'
import Link from 'next/link'
import { fill, type LandingDict } from '@/app/i18n/landing'
import type { FrontArcade as Games } from '@/domain/xps/front'

const playHref = (id: string) => `/browse/xp/${id}/play`

/**
 * A game's cover, through the image optimiser.
 *
 * The covers are PNGs of up to 800 KB, and eleven of them at full size is too
 * much for a front page. `next/image` refuses a local file with a query string,
 * so the `?v=` goes; every deploy changes the optimised address anyway.
 */
function Poster({ cover, sizes }: { cover: string; sizes: string }) {
  return (
    <Image
      src={cover.split('?')[0]}
      alt=""
      width={1280}
      height={720}
      sizes={sizes}
      className="size-full object-cover transition duration-500 group-hover:scale-[1.03]"
    />
  )
}

const FRAME =
  'block aspect-video overflow-hidden border border-line/60 bg-[oklch(0.06_0.02_265)] transition group-hover:border-accent/70'

/**
 * The Arcade on the front page: three games to press, eight more, and the door.
 *
 * The covers are the design, so there is no box around any of it. The name is on
 * the cover, but at the size of the small ones nobody can read it there, which
 * is why those are captioned too. Play goes straight into the game, as it does
 * in the Arcade.
 */
export function FrontArcade({ games, dict }: { games: Games; dict: LandingDict['arcade'] }) {
  if (games.picks.length + games.more.length === 0) return null
  return (
    <section aria-labelledby="front-arcade" className="col-span-6 my-10 sm:my-14">
      <header className="text-center">
        <h2
          id="front-arcade"
          className="font-pixel mx-auto max-w-3xl text-2xl leading-[1.25] text-balance uppercase sm:text-3xl"
        >
          {dict.title}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-balance text-ink-muted">{dict.body}</p>
      </header>

      <ul className="mt-8 grid gap-x-4 gap-y-8 md:grid-cols-3">
        {games.picks.map((game) => (
          <li key={game.id} className="flex flex-col">
            {/* Out of the tab order: the button below is the same link, with a name. */}
            <Link href={playHref(game.id)} tabIndex={-1} aria-hidden className={`group ${FRAME} rounded-2xl hover:border-accent/70`}>
              {game.cover && <Poster cover={game.cover} sizes="(max-width: 768px) 100vw, 360px" />}
            </Link>
            <h3 className="font-pixel mt-4 text-lg uppercase leading-tight">{game.name}</h3>
            <p className="mt-2 mb-4 text-sm leading-relaxed text-ink-muted">{dict.picks[game.id]}</p>
            <Link
              href={playHref(game.id)}
              aria-label={`${dict.play}: ${game.name}`}
              className="mt-auto inline-flex min-h-11 items-center self-start rounded-full bg-accent px-6 text-sm font-medium text-white transition hover:opacity-90"
            >
              {dict.play}
            </Link>
          </li>
        ))}
      </ul>

      <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4 md:gap-x-4">
        {games.more.map((game) => (
          <li key={game.id}>
            <Link href={playHref(game.id)} aria-label={`${dict.play}: ${game.name}`} className="group block">
              <span className={`${FRAME} rounded-xl`}>
                {game.cover && <Poster cover={game.cover} sizes="(max-width: 768px) 50vw, 270px" />}
              </span>
              <span className="mt-2 block text-sm text-ink-muted transition group-hover:text-ink">{game.name}</span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-8 text-center">
        <Link
          href="/arcade"
          className="cta-pixel inline-block rounded-full border border-line bg-surface-raised/70 px-8 py-3.5 text-lg backdrop-blur-sm transition hover:bg-surface-raised"
        >
          {fill(dict.browse, { n: games.total })}
        </Link>
      </p>
    </section>
  )
}
