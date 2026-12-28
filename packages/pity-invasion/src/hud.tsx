'use client'

import { t } from './german'
import styles from './invasion.module.css'
import { sorryLine } from './pity'

/**
 * The strip across the top: score, best, wave, spare ships, the pity the
 * invaders are currently showing you, and the sound switch.
 *
 * Numbers in the pixel face, padded like a cabinet's, so they do not jiggle
 * the row as they grow.
 */
export function Hud({
  score,
  best,
  wave,
  lives,
  pity,
  muted,
  onMute,
}: {
  score: number
  best: number
  wave: number
  lives: number
  pity: number
  muted: boolean
  onMute: () => void
}) {
  return (
    <div className={styles.hud}>
      <div className={styles.hudRow}>
        <span className={styles.stat}>
          <span className={styles.statLabel}>{t('score')}</span>
          <span className={styles.holoText}>{String(score).padStart(5, '0')}</span>
        </span>
        <span className={styles.stat}>
          <span className={styles.statLabel}>{t('best')}</span>
          <span>{String(Math.max(best, score)).padStart(5, '0')}</span>
        </span>
        <span className={styles.stat}>
          <span className={styles.statLabel}>{t('wave')}</span>
          <span>{wave}</span>
        </span>
        <span className={styles.ships} aria-label={t(lives === 1 ? '{n} ships left|one' : '{n} ships left', { n: lives })}>
          {Array.from({ length: Math.max(lives, 0) }, (_, i) => (
            <span key={i} className={styles.shipIcon} />
          ))}
        </span>
        <span className={styles.spacer} />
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
      {pity > 0 && <span className={styles.pill}>{sorryLine(pity)}</span>}
    </div>
  )
}
