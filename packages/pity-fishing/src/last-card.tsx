'use client'

import { FishIcon } from './fish-icon'
import styles from './fishing.module.css'
import { verdict } from './pity'
import { KINDS, SPECIES, type Kind } from './species'

export interface Ending {
  score: number
  night: number
  pity: number
  best: number
  bucket: Partial<Record<Kind, number>>
}

/** The last card: the score, what the fish thought of it, and everything that was in the bucket. */
export function LastCard({ ending, onAgain }: { ending: Ending; onAgain: () => void }) {
  const caught = KINDS.filter(kind => ending.bucket[kind])
  return (
    <div className={styles.over}>
      <div className={styles.card}>
        <span className={styles.kicker}>out of lures</span>
        <span className={`${styles.final} ${styles.tapeText}`}>{ending.score}</span>
        <p className={styles.line}>{verdict(ending.score, ending.pity)}</p>
        {caught.length > 0 && (
          <ul className={styles.bucket}>
            {caught.map(kind => (
              <li key={kind} className={styles.bucketItem} aria-label={`${ending.bucket[kind]} ${SPECIES[kind].name}`}>
                <FishIcon kind={kind} size={42} />
                <span>{ending.bucket[kind]}</span>
              </li>
            ))}
          </ul>
        )}
        <div className={styles.facts}>
          <span>night {ending.night}</span>
          <span>best {ending.best}</span>
        </div>
        <button type="button" autoFocus className={styles.again} onClick={onAgain}>
          PLAY AGAIN
        </button>
      </div>
    </div>
  )
}
