'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useEffect, useState, type ComponentType } from 'react'
import { PadSticker } from '@/app/components/gamepad/sticker'

/**
 * The games at the top of the store, playing.
 *
 * ---------------------------------------------------------------------------
 * Moving, because a still is a promise and this is the proof
 * ---------------------------------------------------------------------------
 * Every cartridge on the shelf below has a picture. These have the game: the
 * real engine in its attract mode, a demo pilot losing to the real thing.
 * Not a recording, so there is no video file to fall out of date with the
 * game, and a preview weighs what its game's canvas weighs.
 *
 * ---------------------------------------------------------------------------
 * One at a time, taking turns
 * ---------------------------------------------------------------------------
 * Several games want the band, and two canvases side by side would halve
 * both of them on a phone. So one plays, and every `TURN` the next takes
 * over - only the one showing is mounted, so only one engine is ever
 * running. The dots under the words choose one by hand, which also stops
 * the turning: somebody who picked a game wants to keep watching it.
 * It also waits while a pointer or the focus is on it. Play is one button for
 * whichever game is showing, so a turn between aiming and pressing opened the
 * next game instead of the one somebody was reading about.
 * Nothing turns for anybody who asked for less motion.
 *
 * A preview is a package's export, loaded on its own: the server has no
 * canvas, and the shelf's bundle should not grow for a band people scroll
 * past. Until the code arrives - and for good, for reduced motion - the
 * cartridge's cover stands in, so the band is never empty.
 *
 * Adding a game here is a line in `PREVIEWS` and its id in the page's list;
 * an id with no preview is simply skipped.
 */

type Preview = ComponentType<{ poster?: string; label: string }>

const PREVIEWS: Record<string, Preview> = {
  'pity-invasion': dynamic(() => import('@kxb/pity-invasion').then(module => module.InvasionPreview), {
    ssr: false,
    loading: () => null,
  }),
  'pity-racer': dynamic(() => import('@kxb/pity-racer').then(module => module.RacerPreview), {
    ssr: false,
    loading: () => null,
  }),
  'pity-shooter': dynamic(() => import('@kxb/pity-shooter').then(module => module.ShooterPreview), {
    ssr: false,
    loading: () => null,
  }),
  'pity-king': dynamic(() => import('@kxb/pity-king').then(module => module.KingPreview), {
    ssr: false,
    loading: () => null,
  }),
}

/** Seconds each game plays before the next takes the band. */
const TURN = 14

export interface SpotlightGame {
  id: string
  name: string
  blurb: string | null
  cover: string | null
  gamepad: boolean
  /** Where Play goes: the shop front's own page, or the space's, whichever band this is. */
  playHref: string
}

export interface SpotlightWords {
  kicker: string
  play: string
  look: string
  gamepad: string
  /** What the moving picture is, for anybody who cannot see it. `{name}` is the game. */
  playing: string
}

export function Spotlight({ games, words }: { games: readonly SpotlightGame[]; words: SpotlightWords }) {
  const shown = games.filter(game => PREVIEWS[game.id])
  const [at, setAt] = useState(0)
  const [held, setHeld] = useState(false)
  /** A pointer or the focus is on the band, so whatever is showing stays. */
  const [pointed, setPointed] = useState(false)
  const [focused, setFocused] = useState(false)
  const waiting = held || pointed || focused

  useEffect(() => {
    if (waiting || shown.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => setAt(i => (i + 1) % shown.length), TURN * 1000)
    return () => window.clearInterval(timer)
  }, [waiting, shown.length])

  const game = shown[at % Math.max(shown.length, 1)]
  if (!game) return null
  const Playing = PREVIEWS[game.id]

  return (
    <section
      aria-labelledby="spotlight-heading"
      // A finger enters as it lands and leaves as it lifts, so a tap is covered too.
      onPointerEnter={() => setPointed(true)}
      onPointerLeave={() => setPointed(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      className="relative isolate mt-6 overflow-hidden rounded-2xl border border-line/60 bg-[#05011a] shadow-[0_0_60px_rgba(255,63,210,0.18)] sm:mt-10"
    >
      <div className="relative aspect-[4/5] w-full sm:aspect-[21/9]">
        {/* Keyed by game, so a turn is a fresh mount: the old engine is disposed, never left running. */}
        <div key={game.id} className="absolute inset-0">
          {game.cover && (
            // eslint-disable-next-line @next/next/no-img-element -- the poster under the canvas, same file the shelf shows
            <img src={game.cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
          )}
          <div className="absolute inset-0">
            <Playing label={words.playing.replace('{name}', game.name)} {...(game.cover ? { poster: game.cover } : {})} />
          </div>
        </div>

        {/* A dark side for the words to stand on: under them on a phone, beside them on a monitor. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05011a] via-[#05011a]/40 to-transparent sm:bg-gradient-to-r sm:via-[#05011a]/30"
        />

        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-5 sm:inset-y-0 sm:right-auto sm:max-w-[46%] sm:justify-end sm:p-8">
          <span className="font-pixel text-xs uppercase tracking-[0.3em] text-[#8ae2ff]">{words.kicker}</span>
          <h2
            id="spotlight-heading"
            className="font-pixel text-[clamp(2rem,6vw,4rem)] uppercase leading-[0.95] text-white [text-shadow:0_0_24px_rgba(255,63,210,0.65),0_3px_0_#12052e]"
          >
            {game.name}
          </h2>
          {game.blurb && <p className="line-clamp-3 max-w-[52ch] text-sm leading-relaxed text-white/80">{game.blurb}</p>}
          <div className="mt-1 flex flex-wrap items-center gap-4">
            <Link
              href={game.playHref}
              className="summon-cta inline-flex items-center rounded-full px-6 py-2.5 font-pixel text-base uppercase tracking-[0.04em]"
            >
              {words.play}
            </Link>
            <Link href={`/browse/xp/${game.id}`} className="text-sm font-medium text-accent transition hover:opacity-80">
              {words.look} →
            </Link>
            {game.gamepad && <PadSticker label={words.gamepad} />}
          </div>
          {shown.length > 1 && (
            <div className="mt-1 flex gap-2">
              {shown.map((other, i) => (
                <button
                  key={other.id}
                  type="button"
                  aria-label={other.name}
                  aria-pressed={i === at}
                  onClick={() => {
                    setAt(i)
                    setHeld(true)
                  }}
                  className={`h-2.5 rounded-full transition-all ${i === at ? 'w-7 bg-white' : 'w-2.5 bg-white/35 hover:bg-white/60'}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
