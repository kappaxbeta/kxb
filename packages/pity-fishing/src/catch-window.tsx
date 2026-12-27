'use client'

import { FishIcon } from './fish-icon'
import styles from './fishing.module.css'
import { SPECIES, type Kind } from './species'

export interface Caught {
  id: number
  kind: Kind
  points: number
  streak: number
  gift: boolean
}

/** What you just landed, as the kind of window that used to interrupt people. */
export function CatchWindow({ caught, onGone }: { caught: Caught; onGone: () => void }) {
  const { name, says } = SPECIES[caught.kind]
  return (
    <div
      key={caught.id}
      className={styles.window}
      role="status"
      onAnimationEnd={e => {
        if (e.target === e.currentTarget) onGone()
      }}
    >
      <div className={styles.windowBar}>
        <span>{name.replace(' ', '_')}.EXE</span>
        <span className={styles.windowX} aria-hidden="true">
          x
        </span>
      </div>
      <div className={styles.windowBody}>
        <FishIcon kind={caught.kind} size={58} />
        <div className={styles.windowText}>
          <span className={styles.windowPoints}>+{caught.points}</span>
          <span>{caught.gift ? 'it jumped in by itself.' : says}</span>
          {caught.streak > 1 && !caught.gift && <span className={styles.windowStreak}>{caught.streak} in a row</span>}
        </div>
      </div>
    </div>
  )
}
