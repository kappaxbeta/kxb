import { Face } from '../art/face'
import { Heart } from '../art/heart'
import { Judge } from '../art/judge'
import { t } from '../german'
import { Around } from './around'
import { Button } from './button'
import { CaseLine } from './case-line'
import type { Clerk } from './clerk'
import { Paper, Said } from './paper'
import { Plays } from './plays'
import screen from './screen.module.css'
import { SympathyCard } from './sympathy-card'
import styles from './verdict-screen.module.css'
import type { Exhibit, View } from './view'

/** The verdict: guilty or not, who wrote what, and who the court is sorry for. */
export function VerdictScreen({ view, clerk }: { view: View; clerk: Clerk }) {
  const { verdict, accused, exhibits, enough } = view
  if (!verdict) return null
  const here = view.people.filter((one) => one.here)
  const ready = here.filter((one) => one.done).length
  const name = accused?.name ?? t('SOMEBODY')
  return (
    <main className={screen.screen} data-page="verdict">
      <div className={screen.scroll}>
        <div className={screen.inner}>
          <section className={styles.ruling}>
            <Judge className={styles.judge} temper={verdict.free ? 'glad' : 'sorry'} />
            <div>
              <h2 className={styles.stamp} data-free={verdict.free || undefined}>
                {verdict.free ? t('NOT GUILTY') : t('GUILTY')}
              </h2>
              <p>
                {verdict.free
                  ? accused?.me
                    ? t('You wrote the best excuse of all. {words}', { words: verdict.words })
                    : t('{name} wrote the best excuse of all. {words}', { name, words: verdict.words })
                  : accused?.me
                    ? t('You are sentenced to {words}.', { words: verdict.words })
                    : t('{name} is sentenced to {words}.', { name, words: verdict.words })}
              </p>
            </div>
          </section>
          <Sorry view={view} />
          <CaseLine view={view} />
          <Plays view={view} />
          {exhibits.length === 0 && <p className={screen.case}>{t('Nobody said a word. The court has seldom been so moved.')}</p>}
          <ul className={styles.exhibits}>
            {[...exhibits].sort((one, other) => other.votes - one.votes).map((one) => (
              <li key={one.index} data-top={one.top || undefined}>
                <Paper letter={one.letter} foot={<Writer exhibit={one} view={view} />}>
                  <Said text={one.text} />
                </Paper>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <footer className={screen.foot}>
        <div className={styles.next}>
          {enough ? (
            <Button kind="big" disabled={verdict.seen} onClick={clerk.goOn}>
              {verdict.seen ? t('WAITING {ready}/{all}', { ready, all: here.length }) : verdict.last ? t('CLOSE THE COURT') : t('NEXT CASE')}
            </Button>
          ) : (
            <>
              <p>{t('It takes three to go on. Waiting for somebody to come back.')}</p>
              <Button onClick={clerk.giveUp}>{t('STOP HERE')}</Button>
            </>
          )}
        </div>
      </footer>
    </main>
  )
}

function Writer({ exhibit, view }: { exhibit: Exhibit; view: View }) {
  const { by, votes, mum } = exhibit
  const points = by ? (view.verdict?.earned[by.id] ?? 0) : 0
  return (
    <div className={styles.writer}>
      {by && <Face seat={by.seat} mood={exhibit.top ? 'glad' : votes === 0 ? 'sad' : 'calm'} size={34} />}
      <span className={styles.name}>
        {by ? (by.me ? t('YOU') : by.name) : t('SOMEBODY')}
        <small>
          {points === 1 ? t('{n} POINT', { n: points }) : t('{n} POINTS', { n: points })}
          {mum && ` · ${t('THANKS, MUM')}`}
        </small>
      </span>
      <span className={styles.votes} role="img" aria-label={votes === 1 ? t('{n} vote', { n: votes }) : t('{n} votes', { n: votes })}>
        <Heart size={22} broken={votes === 0} /> {votes}
      </span>
    </div>
  )
}

/** The act of pity. A card for whoever has a next case to use it in; otherwise a point and a hug. */
function Sorry({ view }: { view: View }) {
  const { sorry, gift } = view.verdict!
  if (!sorry) return null
  return (
    <section className={styles.sorry} data-me={sorry.me || undefined}>
      <Face seat={sorry.seat} mood="sad" size={54} />
      <p>
        {gift ? (
          <Around sentence={sorry.me ? t('The court is so sorry for {who} that you get a sympathy card.') : t('The court is so sorry for {who} that they get a sympathy card.')}>{sorry.me ? t('YOU') : sorry.name}</Around>
        ) : (
          <Around sentence={t('The court is out of cards for {who}, so here is a point and a hug.')}>{sorry.me ? t('YOU|against whom') : sorry.name}</Around>
        )}
      </p>
      {gift && <SympathyCard card={gift} wide />}
    </section>
  )
}
