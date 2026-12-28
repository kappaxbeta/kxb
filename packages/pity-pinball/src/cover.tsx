'use client'

import { useState } from 'react'
import styles from './box-art.module.css'
import { numeral } from '@kxb/tongue'
import { t } from './german'
import { HYPER } from './palette'

/**
 * The cover, as arcade box art laid over the machine already playing.
 *
 * Pity golf's box, for a pinball machine - the same striped spine, KXB ARCADE
 * over a rainbow rule, a title too big for the screen with a pixel extrusion,
 * a starburst sticker making a promise and a footnote taking it back, chips
 * along the bottom - so the pity games read as one shelf. Behind it the
 * attract-mode ghost (./demo) plays a real game, drains included, so the
 * mercy post rising is the first thing a curious person sees.
 *
 * `onPlay` fires on the click (the moment sound may start); `onGone` once the
 * art has faded.
 */

/** Twenty-four points round a circle, alternately long and short: a sticker's starburst. */
function burst(points = 24): string {
  return Array.from({ length: points * 2 }, (_, index) => {
    const angle = (index / (points * 2)) * Math.PI * 2
    const reach = index % 2 === 0 ? 50 : 42
    return `${(50 + Math.cos(angle) * reach).toFixed(2)},${(50 + Math.sin(angle) * reach).toFixed(2)}`
  }).join(' ')
}

const BURST = burst()

export function Cover({ best, onPlay, onGone }: { best: number; onPlay: () => void; onGone: () => void }) {
  const [leaving, setLeaving] = useState(false)
  const palette = {
    '--pink': HYPER.magenta,
    '--cyan': HYPER.cyan,
    '--violet': HYPER.violet,
    '--glow': HYPER.orange,
    '--sun': HYPER.sun,
    '--zenith': HYPER.ink,
    '--deep': HYPER.deep,
    '--ice': HYPER.ice,
  } as React.CSSProperties

  const go = () => {
    onPlay()
    setLeaving(true)
    // The fade's own end is the signal; this is for a page too busy to deliver it.
    window.setTimeout(onGone, 900)
  }

  return (
    <div
      className={`${styles.art} font-pixel`}
      style={palette}
      data-leaving={leaving || undefined}
      onAnimationEnd={(event) => {
        if (leaving && event.target === event.currentTarget) onGone()
      }}
    >
      <div className={styles.spine}>
        <span className={styles.spineText}>{t('HYPERWAVE · HOLO · 3 BALL')}</span>
      </div>

      <div className={styles.body}>
        <div className={styles.header}>
          <span>KXB ARCADE</span>
          <span>{best > 0 ? t('BEST {n}', { n: numeral(best) }) : t('TABLE HW88')}</span>
        </div>
        <div className={styles.rule} />

        <h1 className={styles.title}>
          <span className={styles.word} data-text="PITY">
            <span className={styles.face}>PITY</span>
          </span>
          <span className={`${styles.word} ${styles.indent}`} data-text="PINBALL">
            <span className={styles.face}>PINBALL</span>
          </span>
        </h1>

        <div className={styles.sticker} aria-hidden="true">
          <svg className={styles.burst} viewBox="0 0 100 100">
            <polygon points={BURST} fill={HYPER.magenta} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          <span className={styles.stickerText}>
            {t('NO DRAIN')}
            <br />
            {t('LEFT BEHIND*')}
            <span className={styles.stickerSmall}>{t('drained? the machine cares')}</span>
          </span>
        </div>

        <div className={styles.foot}>
          <div className={styles.chips}>
            <button type="button" autoFocus className={styles.play} onClick={go}>
              {t('PLAY')}
            </button>
            <span className={styles.chip}>{t('TOUCH · KEYS')}</span>
            <span className={styles.chip}>{t('3 BALLS')}</span>
            <span className={styles.chip}>{t('1 PLAYER')}</span>
          </div>
          <span className={styles.footnote}>{t('*a post rises every time you drain')}</span>
        </div>
      </div>
    </div>
  )
}
