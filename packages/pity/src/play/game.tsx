'use client'

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { usePad } from '@kxb/gamepad'
import type { XpHost } from '@kxb/xp/host'

import { useBest } from './best'
import { Board } from './board'
import { Card } from './card'
import { padSheet } from './gamepad'
import { listen } from './keys'
import { Preview } from './preview'
import { createRun } from './run'
import { Touch } from './touch'
import { WORDS, type Tongue } from './words'

/**
 * Pity, on a screen.
 *
 * One person and nobody else, so it takes almost nothing from its host: a place
 * to keep the best score, if there is one. The layout answers to the box it is
 * in rather than to the window, because a room's panel on a wide screen can be
 * narrower than a phone.
 */

export interface PityProps {
  host: XpHost
  tongue: Tongue
  transparent?: boolean
}

/** Glass, where there is room for it. On a phone the numbers sit on the page. */
const GLASS =
  '@lg:rounded-2xl @lg:bg-linear-to-b @lg:from-white/18 @lg:to-white/6 @lg:p-3 ' +
  '@lg:shadow-[inset_0_1px_0_rgb(255_255_255/0.4)]'

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-xs text-white/70">{label}</dt>
      <dd className="text-lg font-bold leading-tight tabular-nums">{value.toLocaleString()}</dd>
    </div>
  )
}

export function PityGame({ host, tongue, transparent = false }: PityProps) {
  const [run] = useState(createRun)
  const view = useSyncExternalStore(run.subscribe, run.view, run.view)
  const best = useBest(host.persistence, view.score, view.phase === 'over')
  const words = WORDS[tongue]
  usePad(useMemo(() => padSheet(words), [words]), view.phase === 'playing')

  useEffect(() => {
    const toggle = () => (run.view().phase === 'paused' ? run.resume() : run.pause())
    const quiet = listen(run.pad, () => run.view().phase === 'playing', toggle)
    // Looking away is a pause. Nobody should lose to a notification.
    window.addEventListener('blur', run.pause)
    return () => {
      quiet()
      window.removeEventListener('blur', run.pause)
    }
  }, [run])

  return (
    <div className={`@container h-full w-full overflow-clip lg:[overflow-clip-margin:3rem] text-white ${transparent ? '' : 'bg-[#071314]'}`}>
      <div className="flex h-full flex-col items-center gap-3 p-3">
        <div className="grid min-h-0 w-full flex-1 grid-cols-[1fr_auto] grid-rows-[auto_minmax(0,1fr)] gap-3 @lg:grid-cols-[7rem_auto_7rem] @lg:grid-rows-[minmax(0,1fr)] @lg:justify-center @lg:gap-5">
          <div className="flex items-start gap-4 @lg:flex-col @lg:items-stretch">
            <button
              type="button"
              // Never focused: Space would press it again instead of dropping.
              onPointerDown={(event) => {
                event.preventDefault()
                if (view.phase === 'playing') run.pad.press('hold')
              }}
              tabIndex={-1}
              className={`w-14 touch-none text-left @lg:w-full ${GLASS}`}
            >
              <span className="mb-1 block text-xs text-white/70">{words.held}</span>
              <Preview kind={view.held} dim={view.swapped} />
            </button>
            <dl className={`flex gap-4 @lg:flex-col @lg:gap-3 ${GLASS}`}>
              <Stat label={words.score} value={view.score} />
              <Stat label={words.level} value={view.level} />
              <div className="hidden @lg:contents">
                <Stat label={words.lines} value={view.lines} />
                <Stat label={words.best} value={best} />
              </div>
            </dl>
          </div>

          <div className="relative col-span-2 row-start-2 min-h-0 @lg:col-span-1 @lg:col-start-2 @lg:row-start-1 @lg:aspect-[1/2] @lg:h-full">
            <Board run={run} shout={words.four} />
            <Card run={run} view={view} best={best} words={words} />
          </div>

          <div className="flex items-start gap-3 @lg:col-start-3 @lg:row-start-1 @lg:flex-col">
            <div className={`@lg:w-full ${GLASS}`}>
              <p className="mb-1 text-xs text-white/70">{words.next}</p>
              <div className="flex gap-2 @lg:flex-col @lg:gap-4">
                {view.queue.slice(0, 3).map((kind, at) => (
                  <div key={at} className={at === 0 ? 'w-12 @lg:w-full' : 'hidden @lg:block @lg:w-4/5'}>
                    <Preview kind={kind} />
                  </div>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={run.pause}
              disabled={view.phase !== 'playing'}
              className="flex h-12 min-w-14 flex-col items-center justify-center gap-1 rounded-xl bg-linear-to-b from-white/25 to-white/8 px-2 text-[11px] font-semibold shadow-[inset_0_1px_0_rgb(255_255_255/0.45)] disabled:opacity-40 @lg:w-full"
            >
              <span aria-hidden className="h-3.5 w-3 border-x-4 border-white" />
              {words.pause}
            </button>
          </div>
        </div>

        <Touch pad={run.pad} words={words.pad} />
      </div>
    </div>
  )
}
