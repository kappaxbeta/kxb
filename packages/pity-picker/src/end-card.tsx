'use client'

import type { Snapshot } from './engine'
import { t } from './german'
import { verdict } from './pity'
import styles from './picker.module.css'

/**
 * The card at the end of a run: the score, what it took, a line from the
 * glitches, and two ways back in - the same maze again, or a new one.
 */
export function EndCard({
  snapshot,
  best,
  onAgain,
  onNew,
}: {
  snapshot: Snapshot
  best: number
  onAgain: () => void
  onNew: () => void
}) {
  return (
    <div className={`${styles.end} font-pixel`}>
      <div className={styles.card} role="dialog" aria-label={t('Run over')}>
        <span className={styles.kicker}>{t('RUN OVER')}</span>
        <span className={`${styles.final} ${styles.holo}`}>{snapshot.score}</span>
        <div className={styles.stats}>
          <span>
            <b>{snapshot.cleared}</b>{t('MAZES')}
          </span>
          <span>
            <b>{snapshot.caughtTotal}</b>{t('PITY')}
          </span>
          <span>
            <b>{best}</b>{t('BEST')}
          </span>
        </div>
        <p className={styles.verdict}>{verdict(snapshot.score, snapshot.cleared, snapshot.caughtTotal)}</p>
        <div className={styles.buttons}>
          <button type="button" autoFocus className={styles.again} onClick={onAgain}>
            {t('AGAIN')}
          </button>
          <button type="button" className={styles.other} onClick={onNew}>
            {t('NEW MAZE')}
          </button>
        </div>
      </div>
    </div>
  )
}
