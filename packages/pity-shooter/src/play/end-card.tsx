'use client'

import { ARSENAL, accuracy, favourite, type Award, type Career, type Tally } from '../rules'
import { t } from '../german'
import { readName } from '../world'
import { Board, type BoardRow } from './board'
import type { View } from './view'

/**
 * How it went.
 *
 * Won or not, everybody's numbers, a few prizes so that most people leave with
 * something, and what this match did to your career. Then the two things you
 * might want next: the same island again, or a different one.
 */

export type Ending = { rows: BoardRow[]; awards: Award[]; mine: Tally | null; won: boolean }

export function EndCard({
  view,
  ending,
  career,
  onAgain,
  onNew,
  onLeave,
}: {
  view: View
  ending: Ending
  career: Career
  onAgain: () => void
  onNew: () => void
  onLeave: () => void
}) {
  const { rows, awards, mine, won } = ending
  const winner = rows.find((row) => row.id === view.winner)
  const named = (id: string) => rows.find((row) => row.id === id)
  const best = mine ? favourite(mine.by) : null
  return (
    <div className="absolute inset-0 flex overflow-y-auto bg-[#03020c]/55 p-3 font-pixel text-white">
      <div className="m-auto w-full max-w-3xl rounded-2xl bg-[#07061a]/92 p-4 sm:px-6" role="dialog" aria-label={t('The match is over')}>
        <h2 className="text-center text-4xl leading-none sm:text-5xl" style={{ color: won ? '#ffd84a' : (winner?.tint ?? '#fff') }}>
          {won ? t('YOU WON') : winner ? t('{name} WON', { name: winner.name }) : t('NOBODY WON')}
        </h2>
        <p className="mt-2 text-center text-base text-white/75">
          {won ? t('No pity required.') : t('The island is sorry for your loss.')} {readName(view.island)} · {view.code}
        </p>

        <div className="mt-3">
          <Board rows={rows} />
        </div>

        {awards.length > 0 && (
          <ul className="mt-3 grid gap-x-8 gap-y-0.5 text-base leading-tight sm:grid-cols-2">
            {awards.map((award) => (
              <li key={award.title} className="flex items-baseline justify-between gap-3">
                <span className="text-amber-200">{t.any(award.title)}</span>
                <span className="text-right text-white/80">
                  <span style={{ color: named(award.id)?.tint }}>{named(award.id)?.name}</span> {award.detail}
                </span>
              </li>
            ))}
          </ul>
        )}

        {mine && (
          <dl className="mt-3 grid grid-cols-3 gap-x-4 gap-y-2 border-t border-white/15 pt-2.5 text-center sm:grid-cols-6">
            <Stat name={t('HEAD SHOTS')} value={String(mine.heads)} />
            <Stat name={t('FARTHEST')} value={`${Math.round(mine.longest)} m`} />
            <Stat name={t('BOOSTERS')} value={String(mine.boosters)} />
            <Stat name={t('BEST GUN')} value={best ? t.any(ARSENAL[best].name) : '·'} />
            <Stat name={t('ALL WINS')} value={`${career.wins}/${career.matches}`} />
            <Stat name={t('ALL AIM')} value={`${Math.round(accuracy(career) * 100)}%`} />
          </dl>
        )}

        <div className="mt-3.5 flex flex-wrap justify-center gap-2.5 text-lg">
          <button
            type="button"
            autoFocus
            onClick={onAgain}
            className="rounded-full bg-cyan-300 px-6 py-2.5 text-[#03020c] transition-transform active:scale-95"
          >
            {t('AGAIN')}
          </button>
          {view.owner && (
            <button type="button" onClick={onNew} className="rounded-full bg-white/15 px-6 py-2.5 transition-transform active:scale-95">
              {t('NEW ISLAND')}
            </button>
          )}
          <button type="button" onClick={onLeave} className="rounded-full bg-white/15 px-6 py-2.5 transition-transform active:scale-95">
            {t('COVER')}
          </button>
        </div>
      </div>
    </div>
  )
}

function Stat({ name, value }: { name: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-white/65">{name}</dt>
      <dd className="text-lg leading-tight">{value}</dd>
    </div>
  )
}
