import type { Session } from '../net'
import { called, t } from '../german'
import { accuracy, ranked } from '../rules'
import { tintOf } from '../scene'

/** Everybody, in order, with the numbers. Held up with Tab, and the middle of the end card. */

export type BoardRow = {
  id: string
  name: string
  tint: string
  own: boolean
  score: number
  deaths: number
  aim: string
  dealt: number
  streak: number
}

export function readBoard(session: Session): BoardRow[] {
  return ranked(session.match).map((fighter) => {
    const own = session.playing && fighter.id === session.me.id
    return {
      id: fighter.id,
      name: own ? t('YOU') : called(fighter.name.toUpperCase(), fighter.isBot),
      tint: tintOf(fighter.id, own),
      own,
      score: fighter.score,
      deaths: fighter.deaths,
      aim: fighter.tally.shots > 0 ? `${Math.round(accuracy(fighter.tally) * 100)}%` : '·',
      dealt: Math.round(fighter.tally.dealt),
      streak: fighter.tally.bestStreak,
    }
  })
}

export function Board({ rows }: { rows: readonly BoardRow[] }) {
  return (
    <table className="w-full text-left text-base leading-tight tabular-nums">
      <thead className="text-sm text-white/65">
        <tr>
          <th className="pb-1.5 font-normal" colSpan={2}>
            {t('WHO')}
          </th>
          <th className="pb-1.5 text-right font-normal">{t('KILLS')}</th>
          <th className="pb-1.5 text-right font-normal">{t('DEATHS')}</th>
          <th className="pb-1.5 text-right font-normal">{t('AIM')}</th>
          <th className="hidden pb-1.5 text-right font-normal sm:table-cell">{t('DAMAGE')}</th>
          <th className="hidden pb-1.5 text-right font-normal sm:table-cell">{t('RUN')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={row.id} className={`border-t border-white/10 ${row.own ? 'bg-cyan-300/15' : ''}`}>
            <td className="w-6 py-1 pl-1 text-white/55">{index + 1}</td>
            <td className="max-w-32 truncate py-1" style={{ color: row.tint }}>
              {row.name}
            </td>
            <td className="py-1 text-right">{row.score}</td>
            <td className="py-1 text-right text-white/75">{row.deaths}</td>
            <td className="py-1 text-right text-white/75">{row.aim}</td>
            <td className="hidden py-1 text-right text-white/75 sm:table-cell">{row.dealt}</td>
            <td className="hidden py-1 pr-1 text-right text-white/75 sm:table-cell">{row.streak}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
