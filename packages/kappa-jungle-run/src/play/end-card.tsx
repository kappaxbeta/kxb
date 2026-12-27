'use client'

import type { Desk, Desktop } from './desk'
import styles from './hud.module.css'

/** What a run is called, by how far it went. */
const TITLES: readonly [from: number, line: string][] = [
  [2400, 'The jungle is telling stories about you.'],
  [1400, 'All the way through the night, and out again.'],
  [1050, 'You ran until the fireflies came out.'],
  [700, 'You saw the sun set on the ruins.'],
  [350, 'You made it to the falls.'],
  [120, 'The canopy knows your name now.'],
  [0, 'Every dragon falls off something first.'],
]

export function EndCard({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  const { far, found, best, bestFound, record, dragon } = desktop
  return (
    <div className={styles.over} style={{ '--aura': dragon.aura } as React.CSSProperties}>
      <div className={styles.card}>
        <p className={styles.kicker}>{record ? 'New best' : `${dragon.name} got`}</p>
        <p className={styles.final}>
          {far}
          <small> m</small>
        </p>
        <p className={styles.verdict}>{TITLES.find(([from]) => far >= from)?.[1]}</p>
        <dl className={styles.facts}>
          <div>
            <dt>Aura balls</dt>
            <dd>{found}</dd>
          </div>
          <div>
            <dt>Best run</dt>
            <dd>{best} m</dd>
          </div>
          <div>
            <dt>Most balls</dt>
            <dd>{bestFound}</dd>
          </div>
        </dl>
        <button type="button" className={styles.main} autoFocus onClick={() => desk.start()}>
          RUN AGAIN
        </button>
        <button type="button" className={styles.other} onClick={() => desk.home()}>
          Change Kappa
        </button>
      </div>
    </div>
  )
}
