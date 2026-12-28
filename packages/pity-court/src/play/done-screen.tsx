import { Face } from '../art/face'
import { Judge } from '../art/judge'
import { t } from '../german'
import { Button } from './button'
import type { Clerk } from './clerk'
import styles from './done-screen.module.css'
import screen from './screen.module.css'
import type { View } from './view'

/** The last page: everybody's points, whoever was pitied most, and the excuse to remember. */
export function DoneScreen({ view, clerk }: { view: View; clerk: Clerk }) {
  const { people, best, enough } = view
  const first = people.filter((one) => one.score === people[0]?.score)
  const pity = Math.max(0, ...people.map((one) => one.pitied))
  const pitied = pity > 0 ? people.filter((one) => one.pitied === pity) : []
  const names = (list: typeof people) => list.map((one) => (one.me ? t('YOU') : one.name)).join(t(' AND '))
  return (
    <main className={screen.screen} data-page="done">
      <div className={screen.scroll}>
        <div className={`${screen.inner} ${styles.done}`}>
          <section className={styles.head}>
            <Judge className={styles.judge} temper="glad" />
            <div>
              <p>{t('BEST LIAR IN THE ROOM')}</p>
              <h2>{names(first)}</h2>
            </div>
          </section>
          <ol className={styles.table}>
            {people.map((one) => (
              <li key={one.id} data-me={one.me || undefined}>
                <Face seat={one.seat} mood={one.here ? (first.includes(one) ? 'glad' : pitied.includes(one) ? 'sad' : 'calm') : 'gone'} />
                <span className={styles.name}>{one.me ? t('YOU') : one.name}</span>
                {pitied.includes(one) && <span className={styles.pity}>{t('MOST PITIED')}</span>}
                <b>{one.score}</b>
              </li>
            ))}
          </ol>
          {best && (
            <figure className={styles.best}>
              <figcaption>{t('EXCUSE OF THE EVENING, BY {name}', { name: best.name })}</figcaption>
              <blockquote>{best.text}</blockquote>
              <p>{best.votes === 1 ? t('For {crime}. {n} vote.', { crime: best.crime, n: best.votes }) : t('For {crime}. {n} votes.', { crime: best.crime, n: best.votes })}</p>
            </figure>
          )}
        </div>
      </div>
      <footer className={screen.foot}>
        <Button kind="big" className={styles.again} disabled={!enough} onClick={clerk.start}>
          {enough ? t('ANOTHER SESSION') : t('IT TAKES THREE')}
        </Button>
      </footer>
    </main>
  )
}
