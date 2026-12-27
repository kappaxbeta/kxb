'use client'

import { Logo } from './logo'
import type { Run, View } from './run'
import type { Words } from './words'

/** What is laid over the well when nothing is falling: the title, a pause, the end. */

const KEYS = (words: Words) => [
  ['← →', words.keys.move],
  ['↑', words.keys.turn],
  ['↓', words.keys.down],
  [words.space, words.keys.drop],
  ['C', words.keys.hold],
  ['P', words.keys.pause],
]

export function Card({
  run,
  view,
  best,
  words,
}: {
  run: Run
  view: View
  best: number
  words: Words
}) {
  if (view.phase === 'playing') return null
  const over = view.phase === 'over'
  const paused = view.phase === 'paused'

  return (
    <div
      // The end waits a moment: the pile goes grey first, and that is the joke.
      className={`absolute inset-0 grid place-items-center rounded-xl bg-[#071314]/80 p-4 text-center ${
        over ? 'transition-opacity delay-500 duration-300 starting:opacity-0' : ''
      }`}
    >
      <div className="flex flex-col items-center gap-5">
        <h1 className="text-4xl font-extrabold tracking-tight text-balance text-[#fff1d0]">
          {over ? words.over : paused ? words.paused : <Logo className="w-64 max-w-full" />}
        </h1>

        {over ? (
          <p className="text-white/75">
            <span className="block text-3xl font-bold tabular-nums text-white">
              {view.score.toLocaleString()}
            </span>
            {view.score > 0 && view.score >= best && words.newBest}
          </p>
        ) : (
          <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-1.5 text-left text-sm pointer-coarse:hidden">
            {KEYS(words).map(([key, does]) => (
              <div key={key} className="contents">
                <dt className="text-right font-semibold text-white">{key}</dt>
                <dd className="text-white/75">{does}</dd>
              </div>
            ))}
          </dl>
        )}

        <button
          // Focused, so Enter or Space starts. Keyed by phase or a second card
          // would reuse the first one's button and never take the focus.
          key={view.phase}
          autoFocus
          type="button"
          onClick={paused ? run.resume : run.start}
          className="rounded-full bg-linear-to-b from-[#ffb3a6] via-[#ff6b57] to-[#ff8a5c] px-8 py-3 font-bold text-[#071314] shadow-[inset_0_2px_1px_rgb(255_255_255/0.7),0_6px_24px_rgb(255_107_87/0.45)] hover:brightness-110 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {over ? words.again : paused ? words.resume : words.start}
        </button>
      </div>
    </div>
  )
}
