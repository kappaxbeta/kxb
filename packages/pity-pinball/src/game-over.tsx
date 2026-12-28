'use client'

import { numeral } from '@kxb/tongue'
import { t } from './german'
import { OUT_OF_MERCY } from './pity'
import type { View } from './session'

/**
 * The end: the score in sunset chrome, the best on this machine, how many times the
 * machine felt sorry, and the one button.
 */
export function GameOver({ view, best, onAgain }: { view: View; best: number; onAgain: () => void }) {
  const record = view.score > 0 && view.score >= best
  return (
    <div className="absolute inset-0 grid place-items-center bg-black/45 p-6 font-pixel text-white">
      <div className="pinball-panel pinball-pop w-full max-w-sm rounded-3xl px-6 py-7 text-center">
        <div className="text-sm tracking-[0.35em] text-white/70">GAME OVER</div>
        <div className="pinball-chrome mt-3 text-5xl tabular-nums">{numeral(view.score)}</div>
        <div className="mt-2 text-sm tracking-[0.25em] text-amber-100/80">
          {record ? t('NEW BEST ON THIS MACHINE') : t('BEST {n}', { n: numeral(best) })}
        </div>
        <div className="mt-5 text-xs tracking-[0.2em] text-cyan-100/80">{t.any(OUT_OF_MERCY)}</div>
        <div className="mt-1 text-xs tracking-[0.2em] text-white/50">
          {t(view.pity === 1 ? 'IT FELT SORRY FOR YOU {n} TIME.' : 'IT FELT SORRY FOR YOU {n} TIMES.', { n: view.pity })}
        </div>
        <button
          type="button"
          autoFocus
          onClick={onAgain}
          className="mt-6 rounded-full bg-gradient-to-r from-fuchsia-400 via-amber-300 to-cyan-300 px-8 py-3 text-lg tracking-[0.25em] text-[#05021a] transition-transform active:scale-95"
        >
          {t('PLAY AGAIN')}
        </button>
      </div>
    </div>
  )
}
