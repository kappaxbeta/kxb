import { Judge } from '../art/judge'
import { t } from '../german'
import { Button } from './button'
import { CaseLine } from './case-line'
import type { Clerk } from './clerk'
import { PeopleStrip } from './people-strip'
import { Plays } from './plays'
import screen from './screen.module.css'
import { Hand } from './hand'
import type { View } from './view'
import { WritingPage } from './writing-page'
import styles from './writing-screen.module.css'

/** Everybody writes the accused an excuse: the page, what you may play, and who is still at it. */
export function WritingScreen({ view, drafts, clerk }: { view: View; drafts: readonly [string, string]; clerk: Clerk }) {
  const { writing, handedIn, me, late } = view
  const watching = !me?.seated
  const ready = drafts.slice(0, writing.pages).some((one) => one.trim())
  return (
    <main className={screen.screen} data-page="writing">
      <div className={screen.scroll}>
        <div className={`${screen.inner} ${styles.desk}`}>
          <div className={styles.side}>
            <CaseLine view={view} evidence />
            <Judge className={styles.judge} />
          </div>
          <div className={styles.main}>
            {watching ? (
              <p className={screen.case}>{t('You came in halfway. Watch this one, and you play from the next case.')}</p>
            ) : handedIn ? (
              <div className={styles.handed}>
                <h2>{t('HANDED IN')}</h2>
                {drafts.slice(0, writing.pages).filter((one) => one.trim()).map((one, index) => (
                  <p key={index}>{one}</p>
                ))}
                {writing.may && <Button onClick={clerk.takeBack}>{t('TAKE IT BACK')}</Button>}
              </div>
            ) : writing.may ? (
              <form
                className={styles.form}
                onSubmit={(event) => {
                  event.preventDefault()
                  clerk.handIn()
                }}
              >
                {late && <p className={styles.late}>{t('Take your time. The doctor says 30 seconds.')}</p>}
                {([0, 1] as const).slice(0, writing.pages).map((page) => (
                  <WritingPage key={page} page={page} view={view} text={drafts[page]} clerk={clerk} />
                ))}
                <Button kind="big" type="submit" disabled={!ready}>
                  {t('HAND IT IN')}
                </Button>
              </form>
            ) : (
              <p className={screen.case}>{late ? t('Everybody is waiting for {names}, who has a note from the doctor.', { names: late.map((one) => one.name).join(t(' and ')) }) : t('Time is up. No excuse.')}</p>
            )}
            <Plays view={view} />
            {!watching && !handedIn && <Hand view={view} clerk={clerk} />}
          </div>
        </div>
      </div>
      <footer className={`${screen.foot} ${styles.foot}`}>
        <PeopleStrip view={view} doing={t('Everybody has an excuse')} waiting={t('still writing')} />
      </footer>
    </main>
  )
}
