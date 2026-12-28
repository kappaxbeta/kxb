import { Judge } from '../art/judge'
import { t } from '../german'
import { CaseLine } from './case-line'
import { Paper, Said } from './paper'
import { Plays } from './plays'
import styles from './reading-screen.module.css'
import screen from './screen.module.css'
import type { View } from './view'

/** One excuse at a time, large, and without a name: laughing at it is the point, and not at whom. */
export function ReadingScreen({ view }: { view: View }) {
  const exhibit = view.exhibits[Math.min(view.shown, view.exhibits.length - 1)]
  return (
    <main className={screen.screen} data-page="reading">
      <div className={screen.scroll}>
        <div className={`${screen.inner} ${styles.reading}`}>
          <CaseLine view={view} />
          <div className={styles.stand}>
            <Judge className={styles.judge} temper="glad" />
            {exhibit && (
              <div key={exhibit.index} className={styles.sheet} aria-live="polite">
                <Paper letter={exhibit.letter} big>
                  <Said text={exhibit.text} />
                </Paper>
              </div>
            )}
          </div>
          <Plays view={view} />
          <ol className={styles.dots} aria-label={t('Exhibit {n} of {all}', { n: view.shown + 1, all: view.exhibits.length })}>
            {view.exhibits.map((one) => (
              <li key={one.index} data-on={one.index <= view.shown || undefined} />
            ))}
          </ol>
        </div>
      </div>
    </main>
  )
}
