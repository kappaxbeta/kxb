import { t } from './german'
import { frameRolls, FRAMES, marks, progress, totals } from './score'
import styles from './bowling.module.css'

/**
 * The sheet: ten frames, the little boxes, the running total.
 *
 * Pure from the rolls - see ./score - so it is a plain component with no state
 * of its own, and the frame being bowled is lit simply because `progress` says
 * it is next.
 */
export function Scoreboard({ rolls }: { rolls: number[] }) {
  const frames = frameRolls(rolls)
  const sums = totals(rolls)
  const now = progress(rolls)
  return (
    <ol className={styles.sheet} aria-label={t('Scoresheet')}>
      {Array.from({ length: FRAMES }, (_, f) => {
        const tenth = f === FRAMES - 1
        const shown = frames[f] ? marks(frames[f], tenth) : []
        const lit = !now.over && now.frame === f
        return (
          <li key={f} className={styles.frame} data-lit={lit || undefined} data-tenth={tenth || undefined}>
            <span className={styles.frameNo}>{f + 1}</span>
            <span className={styles.boxes}>
              {Array.from({ length: tenth ? 3 : 2 }, (_, i) => {
                const mark = shown[i] ?? ''
                return (
                  <span key={i} className={styles.box} data-mark={mark || undefined}>
                    {mark}
                  </span>
                )
              })}
            </span>
            <span className={styles.total}>{sums[f] ?? ''}</span>
          </li>
        )
      })}
    </ol>
  )
}
