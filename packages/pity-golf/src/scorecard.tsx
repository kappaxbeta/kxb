'use client'

import { useState } from 'react'
import { FoilCard } from './foil-card'
import { t } from './german'
import { relative, scoreName } from './pity'
import type { View } from './session'

/**
 * The card: nine columns, par and yours, and the total against par.
 *
 * Shown on demand mid-round and on its own at the end, where it also says
 * what kind of round that was, offers the same course again or a new one, and
 * copies a link to this course so somebody else can suffer the same holes.
 */

function verdict(over: number): string {
  if (over <= -3) return t('SUNSET LEGEND')
  if (over <= 0) return t('SMOOTH OPERATOR')
  if (over <= 8) return t('AESTHETIC')
  if (over <= 18) return t('GENTLY PITIED')
  return t('THE HOLES WEPT FOR YOU')
}

function tone(strokes: number, par: number): string {
  const over = strokes - par
  if (strokes === 1) return 'text-yellow-200'
  if (over < 0) return 'text-cyan-200'
  if (over === 0) return 'text-white'
  if (over <= 2) return 'text-fuchsia-300'
  return 'text-orange-300'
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
  const [copied, setCopied] = useState(false)
  const played = view.card.flatMap((strokes, index) => (strokes == null ? [] : [{ strokes, par: view.pars[index] }]))
  const total = played.reduce((sum, hole) => sum + hole.strokes, 0)
  const over = played.reduce((sum, hole) => sum + hole.strokes - hole.par, 0)

  const share = () => {
    // Always the standalone page: from inside an XP room, the room's own URL is not the course.
    const url = `${window.location.origin}/experiment/pity-golf?course=${view.code}`
    void navigator.clipboard?.writeText(url).then(() => setCopied(true))
  }

  return (
    <FoilCard>
      <div className="w-full">
        {final ? (
          <div className="mb-4 text-center">
            <p className="text-sm tracking-[0.4em] text-cyan-200/80">{t('ROUND OVER · COURSE {code}', { code: view.code })}</p>
            <p className="golf-chrome mt-2 text-4xl sm:text-5xl">{verdict(over)}</p>
          </div>
        ) : (
          <p className="mb-3 text-center text-sm tracking-[0.4em] text-cyan-200/80">{t('COURSE {code}', { code: view.code })}</p>
        )}

        <div className="grid grid-cols-[auto_repeat(9,minmax(0,1fr))] gap-x-1 gap-y-1.5 text-center text-sm sm:text-lg">
          <span className="pr-2 text-left text-white/50">{t('HOLE')}</span>
          {view.pars.map((_, index) => (
            <span
              key={`n${index}`}
              className={index + 1 === view.hole && !final ? 'text-fuchsia-300' : 'text-white/70'}
            >
              {index + 1}
            </span>
          ))}
          <span className="pr-2 text-left text-white/50">PAR</span>
          {view.pars.map((par, index) => (
            <span key={`p${index}`} className="text-white/60">
              {par}
            </span>
          ))}
          <span className="pr-2 text-left text-white/50">{t('YOU')}</span>
          {view.card.map((strokes, index) => (
            <span
              key={`s${index}`}
              title={strokes == null ? undefined : scoreName(strokes, view.pars[index])}
              className={strokes == null ? 'text-white/25' : tone(strokes, view.pars[index])}
            >
              {strokes ?? '·'}
            </span>
          ))}
        </div>

        <div className="mt-4 flex items-baseline justify-center gap-4 text-xl sm:text-2xl">
          <span>
            {t('TOTAL')} <span className="text-cyan-200">{total}</span>
          </span>
          <span className="text-fuchsia-300">{relative(over)}</span>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-lg">
          {final ? (
            <>
              <button
                type="button"
                onClick={onAgain}
                className="golf-glow rounded-full border-2 border-white/80 bg-white/10 px-6 py-2 active:scale-95"
              >
                {t('SAME COURSE')}
              </button>
              <button
                type="button"
                onClick={onNew}
                className="rounded-full border-2 border-cyan-200/70 bg-white/5 px-6 py-2 active:scale-95"
              >
                {t('NEW COURSE')}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="golf-glow rounded-full border-2 border-white/80 bg-white/10 px-6 py-2 active:scale-95"
            >
              {t('BACK TO IT')}
            </button>
          )}
          <button
            type="button"
            onClick={share}
            className="rounded-full bg-white/5 px-4 py-2 text-base text-white/70 active:scale-95"
          >
            {copied ? t('LINK COPIED') : t('COPY LINK')}
          </button>
        </div>
      </div>
    </FoilCard>
  )
}
