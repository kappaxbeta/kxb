'use client'

import styles from './fishing.module.css'
import { t } from './german'
import { sorryLine } from './pity'

/**
 * What lies over the sea while you play: score, best, night, spare lures, how
 * much is in the bucket against what tonight wants, the sun, and the pity you
 * are currently being shown.
 *
 * The sun is here as well as in the sky because down in the deep there is no
 * sky, and that is exactly where you forget the time.
 */
export function Hud({
  score,
  best,
  night,
  lures,
  tonight,
  quota,
  light,
  pity,
  muted,
  onMute,
}: {
  score: number
  best: number
  night: number
  lures: number
  tonight: number
  quota: number
  light: number
  pity: number
  muted: boolean
  onMute: () => void
}) {
  const enough = tonight >= quota
  return (
    <div className={styles.hud}>
      <div className={styles.hudRow}>
        <span className={styles.stat}>
          <span className={styles.statLabel}>{t('score')}</span>
          <span className={styles.tapeText}>{String(score).padStart(5, '0')}</span>
        </span>
        <span className={`${styles.stat} ${styles.best}`}>
          <span className={styles.statLabel}>{t('best')}</span>
          <span>{String(Math.max(best, score)).padStart(5, '0')}</span>
        </span>
        <span className={styles.stat}>
          <span className={styles.statLabel}>{t('night')}</span>
          <span>{night}</span>
        </span>
        <span className={styles.lures} role="img" aria-label={t('{n} lures left', { n: lures })}>
          {Array.from({ length: Math.max(lures, 0) }, (_, i) => (
            <span key={i} className={styles.lureIcon} />
          ))}
        </span>
        <span className={styles.spacer} />
        <button
          type="button"
          className={styles.iconButton}
          // Never keeps the focus: Space is the reel, and must not press this instead.
          onClick={e => {
            e.currentTarget.blur()
            onMute()
          }}
          aria-label={muted ? t('Sound on') : t('Sound off')}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </div>
      <div className={styles.evening}>
        <span
          className={styles.dial}
          data-low={light < 0.25 || undefined}
          role="img"
          aria-label={t('{n}% of the daylight left', { n: Math.round(light * 100) })}
        >
          <span className={styles.dialSun} style={{ transform: `translateY(${(1 - light) * 100}%)` }} />
        </span>
        <span className={styles.meter} data-enough={enough || undefined}>
          <span className={styles.meterFill} style={{ transform: `scaleX(${Math.min(1, tonight / quota)})` }} />
          <span className={styles.meterText}>{enough ? t('{n} · enough for tonight', { n: tonight }) : t('bucket {n} / {quota}', { n: tonight, quota })}</span>
        </span>
      </div>
      {pity > 0 && <span className={styles.pill}>{sorryLine(pity)}</span>}
    </div>
  )
}
