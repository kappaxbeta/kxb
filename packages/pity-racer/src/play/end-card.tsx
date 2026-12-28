import { paintOf } from '../scene'
import { t } from '../german'
import styles from './card.module.css'
import { clock, comma, nth, type View } from './view'

/** Who came where. It goes on filling in while the others come home. */
export function EndCard({ view, newBest, online, onAgain, onNew, onLeave }: { view: View; newBest: boolean; online: boolean; onAgain: () => void; onNew: () => void; onLeave: () => void }) {
  const place = view.board.findIndex((car) => car.me) + 1
  const winner = view.board[0]?.time ?? 0
  const over = view.phase === 'over'
  const solo = view.board.length === 1
  return (
    <div className={`${styles.shade} font-pixel`}>
      <section className={styles.card} aria-label={t('Result')}>
        <h2 className={styles.head} data-first={place === 1 || undefined}>
          {solo ? t('TIME') : place > 0 ? t('{n}{th}', { n: place, th: nth(place) }) : t('RESULT')}
        </h2>
        <p className={styles.line}>
          {t(newBest ? 'Your best lap on this course.' : place === 1 ? 'Nobody felt sorry for you.' : place > 0 && place === view.board.length && !solo ? 'The boxes did what they could.' : over ? 'That is everybody.' : 'Waiting for the rest.')}
        </p>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">{t('Place')}</span>
              </th>
              <th scope="col">{t('DRIVER')}</th>
              <th scope="col">{t('TIME')}</th>
              <th scope="col">{t('BEST LAP')}</th>
            </tr>
          </thead>
          <tbody>
            {view.board.map((car, index) => (
              <tr key={car.id} data-me={car.me || undefined}>
                <td>{index + 1}</td>
                <td>
                  <span className={styles.chip} style={{ background: paintOf(car.slot) }} />
                  {car.name}
                </td>
                <td>{car.time === null ? (over ? t('DNF') : '…') : index === 0 ? clock(car.time) : `+${comma((car.time - winner).toFixed(2))}`}</td>
                <td>{car.bestLap === null ? '-' : clock(car.bestLap)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={styles.row}>
          <button type="button" className={styles.main} onClick={onAgain} disabled={!view.canStart} autoFocus>
            {view.asking ? t('ASKING…') : t('AGAIN')}
          </button>
          <button type="button" onClick={onNew} disabled={!view.canStart}>
            {t('NEW COURSE')}
          </button>
          <button type="button" onClick={onLeave}>
            {t('COVER')}
          </button>
        </div>
        {online && !view.canStart && <p className={styles.line}>{t('Somebody is still racing. You can go again when they are home.')}</p>}
      </section>
    </div>
  )
}
