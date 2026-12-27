'use client'

import { useEffect, useState } from 'react'
import type { View } from './session'

/**
 * The card: each tower, how many times you fell on it, what it was called, and
 * what it scored - with the round's total and the best this browser has seen.
 *
 * Mid-round it is a look at the card so far, closable. At the end it is the
 * end: play the same towers again, or grow three new ones. The best score is
 * kept in localStorage. The card only ever mounts after a click, never in the
 * server's HTML, so it can read storage while it renders.
 */

const BEST_KEY = 'pity-king-best'

function readBest(): number {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0
  } catch {
    return 0
  }
}

function keepBest(score: number): void {
  try {
    window.localStorage.setItem(BEST_KEY, String(score))
  } catch {
    // A browser that refuses storage just never has a best.
  }
}

export function Scorecard({
  view,
  final,
  onAgain,
  onNew,
  onClose,
}: {
  view: View
  final: boolean
  onAgain: () => void
  onNew: () => void
  onClose: () => void
}) {
  // The best from before this round, so beating it can be said once.
  const [best] = useState(readBest)
  useEffect(() => {
    if (final && view.score > best) keepBest(view.score)
  }, [final, view.score, best])

  const falls = view.card.reduce((sum, row) => sum + row.falls, 0)
  const record = final && view.score > best

  return (
    <div className="absolute inset-0 grid place-items-center bg-[#04010f]/70 p-4 font-pixel text-white backdrop-blur-sm">
      <div className="king-panel king-pop w-full max-w-md rounded-2xl p-5">
        <h2 className={`text-center text-4xl ${final ? 'king-gold' : 'king-holo'}`}>{final ? 'LONG LIVE YOU' : 'THE CARD'}</h2>
        <p className="mt-1 text-center text-sm text-white/50">TOWERS {view.code}</p>

        <table className="mt-5 w-full text-left text-base">
          <thead className="text-white/45">
            <tr>
              <th className="pb-2 font-normal">TOWER</th>
              <th className="pb-2 font-normal">FALLS</th>
              <th className="pb-2 font-normal"></th>
              <th className="pb-2 text-right font-normal">POINTS</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: view.towers }, (_, index) => {
              const row = view.card[index]
              return (
                <tr key={index} className="border-t border-white/10">
                  <td className="py-2">{index + 1}</td>
                  <td className="py-2 text-fuchsia-300">{row ? row.falls : '·'}</td>
                  <td className="py-2 text-cyan-200">{row?.name ?? ''}</td>
                  <td className="py-2 text-right">{row ? row.points.toLocaleString('en') : '·'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>

        <div className="mt-4 flex items-baseline justify-between border-t border-white/20 pt-3">
          <span className="text-white/60">{falls === 1 ? '1 FALL' : `${falls} FALLS`}</span>
          <span className="text-2xl text-amber-200">{view.score.toLocaleString('en')}</span>
        </div>
        <p className="mt-1 text-right text-sm text-white/45">
          {record ? 'A NEW BEST' : `BEST ${best.toLocaleString('en')}`}
        </p>

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {final ? (
            <>
              <button type="button" onClick={onAgain} className="rounded-full bg-fuchsia-500 px-5 py-2.5 text-lg text-[#04010f] active:scale-95">
                AGAIN
              </button>
              <button type="button" onClick={onNew} className="king-panel rounded-full px-5 py-2.5 text-lg active:scale-95">
                NEW TOWERS
              </button>
            </>
          ) : (
            <button type="button" onClick={onClose} className="king-panel rounded-full px-6 py-2.5 text-lg active:scale-95">
              BACK TO THE TOWER
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
