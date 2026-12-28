'use client'

import type { Snapshot } from './engine'
import { t } from './german'
import { mercyShort } from './pity'
import styles from './picker.module.css'

/**
 * The strip along the top while a run is on: score on the left, lives and the
 * pity in the middle, sound on the right. Only what a glance needs - which
 * maze you are on is written in the nest itself (./engine `nestText`).
 */
export function Hud({ snapshot, muted, onMute }: { snapshot: Snapshot; muted: boolean; onMute: () => void }) {
  return (
    <div className={styles.hud}>
      <div className={styles.score}>
        <span className={styles.label}>{t('SCORE')}</span>
        <span className={`${styles.scoreValue} ${styles.holo}`}>{snapshot.score}</span>
      </div>
      <div className={styles.middle}>
        <div className={styles.lives} aria-label={t('{n} lives', { n: snapshot.lives })}>
          {Array.from({ length: Math.max(0, snapshot.lives) }, (_, i) => (
            <span key={i} className={styles.life} />
          ))}
        </div>
        {snapshot.caught > 0 && (
          <span className={styles.pill}>
            {t('PITY ×{n}', { n: snapshot.caught })} · {mercyShort(snapshot.caught)}
          </span>
        )}
      </div>
      <button
        type="button"
        className={styles.iconButton}
        onClick={onMute}
        aria-label={t(muted ? 'Sound on' : 'Sound off')}
        aria-pressed={muted}
      >
        {muted ? '🔇' : '🔊'}
      </button>
    </div>
  )
}
