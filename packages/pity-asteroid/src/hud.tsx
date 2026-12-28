'use client'

import styles from './asteroid.module.css'
import { t } from './german'
import { sorryLine } from './pity'

/**
 * What lies over the field while you play: score, best, wave, spare ships,
 * the pity you are currently being shown, the sound switch - and, where there
 * are thumbs, the warp button.
 *
 * The strip lets touches through to the field under it, because the field
 * goes all the way up: a rock behind the score is still a rock.
 */
export function Hud({
  score,
  best,
  wave,
  lives,
  pity,
  muted,
  onMute,
  onWarp,
}: {
  score: number
  best: number
  wave: number
  lives: number
  pity: number
  muted: boolean
  onMute: () => void
  onWarp: () => void
}) {
  return (
    <>
      {/* `data-thumbs`: there is a stick on the left, so the site's way-out latch moves up off it. */}
      <div className={styles.hud} data-thumbs>
        <div className={styles.hudRow}>
          <span className={styles.stat}>
            <span className={styles.statLabel}>{t('score')}</span>
            <span className={styles.tapeText}>{String(score).padStart(5, '0')}</span>
          </span>
          <span className={styles.stat}>
            <span className={styles.statLabel}>{t('best')}</span>
            <span>{String(Math.max(best, score)).padStart(5, '0')}</span>
          </span>
          <span className={styles.stat}>
            <span className={styles.statLabel}>{t('wave')}</span>
            <span>{wave}</span>
          </span>
          <span className={styles.ships} role="img" aria-label={t('{n} ships left', { n: lives })}>
            {Array.from({ length: Math.max(lives, 0) }, (_, i) => (
              <span key={i} className={styles.shipIcon} />
            ))}
          </span>
          <span className={styles.spacer} />
          <button
            type="button"
            className={styles.iconButton}
            // Never keeps the focus: Space is the trigger, and must not press this instead.
            onClick={e => {
              e.currentTarget.blur()
              onMute()
            }}
            aria-label={muted ? t('Sound on') : t('Sound off')}
          >
            {muted ? '🔇' : '🔊'}
          </button>
        </div>
        {pity > 0 && <span className={styles.pill}>{sorryLine(pity)}</span>}
      </div>
      <button
        type="button"
        className={styles.warp}
        // On the way down, not on the click: a warp is asked for in a hurry, often with a thumb already on the glass.
        onPointerDown={e => {
          e.preventDefault()
          onWarp()
        }}
      >
        {t('WARP')}
      </button>
    </>
  )
}
