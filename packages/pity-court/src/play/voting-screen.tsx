import { Heart } from '../art/heart'
import { t } from '../german'
import { CaseLine } from './case-line'
import type { Clerk } from './clerk'
import { Hand } from './hand'
import { Paper, Said } from './paper'
import { PeopleStrip } from './people-strip'
import { Plays } from './plays'
import screen from './screen.module.css'
import type { View } from './view'
import styles from './voting-screen.module.css'

/** Which excuse would you believe? All of them at once, and one heart to give away. */
export function VotingScreen({ view, clerk }: { view: View; clerk: Clerk }) {
  const may = view.me?.seated ?? false
  return (
    <main className={screen.screen} data-page="voting">
      <div className={screen.scroll}>
        <div className={screen.inner}>
          <CaseLine view={view} />
          <Plays view={view} />
          {may && <Hand view={view} clerk={clerk} />}
          <ul className={styles.exhibits}>
            {view.exhibits.map((one) => {
              const chosen = view.vote === one.index
              return (
                <li key={one.index} data-chosen={chosen || undefined} data-mine={one.mine || undefined}>
                  <Paper
                    letter={one.letter}
                    foot={
                      <div className={styles.foot}>
                        {one.mine ? (
                          <span className={styles.yours}>{t('YOURS. IT IS VERY GOOD.')}</span>
                        ) : (
                          <>
                            <button type="button" className={styles.vote} aria-pressed={chosen} disabled={!may || one.text === null} onClick={() => clerk.vote(one.index)}>
                              <Heart broken={!chosen} /> {chosen ? t('YOUR VOTE') : t('VOTE FOR THIS')}
                            </button>
                            {one.text !== null && (
                              <button type="button" className={styles.hide} aria-label={t('Hide exhibit {letter}', { letter: one.letter })} onClick={() => clerk.hideExhibit(one.index)}>
                                {t('HIDE')}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    }
                  >
                    <Said text={one.text} />
                  </Paper>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
      <footer className={screen.foot}>
        <PeopleStrip view={view} doing={t('Everybody has voted')} waiting={t('still thinking')} />
      </footer>
    </main>
  )
}
