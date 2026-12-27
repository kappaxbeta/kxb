import { paintOf } from '../scene'
import styles from './card.module.css'
import { clock, nth, type View } from './view'

/** Who came where. It goes on filling in while the others come home. */
export function EndCard({ view, newBest, online, onAgain, onNew, onLeave }: { view: View; newBest: boolean; online: boolean; onAgain: () => void; onNew: () => void; onLeave: () => void }) {
  const place = view.board.findIndex((car) => car.me) + 1
  const winner = view.board[0]?.time ?? 0
  const over = view.phase === 'over'
  const solo = view.board.length === 1
  return (
    <div className={`${styles.shade} font-pixel`}>
      <section className={styles.card} aria-label="Result">
        <h2 className={styles.head} data-first={place === 1 || undefined}>
          {solo ? 'TIME' : place > 0 ? `${place}${nth(place)}` : 'RESULT'}
        </h2>
        <p className={styles.line}>
          {newBest ? 'Your best lap on this course.' : place === 1 ? 'Nobody felt sorry for you.' : place > 0 && place === view.board.length && !solo ? 'The boxes did what they could.' : over ? 'That is everybody.' : 'Waiting for the rest.'}
        </p>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Place</span>
              </th>
              <th scope="col">DRIVER</th>
              <th scope="col">TIME</th>
              <th scope="col">BEST LAP</th>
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
                <td>{car.time === null ? (over ? 'DNF' : '…') : index === 0 ? clock(car.time) : `+${(car.time - winner).toFixed(2)}`}</td>
                <td>{car.bestLap === null ? '-' : clock(car.bestLap)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={styles.row}>
          <button type="button" className={styles.main} onClick={onAgain} disabled={!view.canStart} autoFocus>
            {view.asking ? 'ASKING…' : 'AGAIN'}
          </button>
          <button type="button" onClick={onNew} disabled={!view.canStart}>
            NEW COURSE
          </button>
          <button type="button" onClick={onLeave}>
            COVER
          </button>
        </div>
        {online && !view.canStart && <p className={styles.line}>Somebody is still racing. You can go again when they are home.</p>}
      </section>
    </div>
  )
}
