'use client'

import { useState } from 'react'

import styles from './box-art.module.css'
import { t } from './german'
import { INK } from './palette'

/**
 * The cover, as arcade box art laid over a game that is already on.
 *
 * The Pity shelf's box: a spine down the left edge, KXB ARCADE and the best
 * score across the top, the title too big for the screen, a starburst sticker
 * making a promise and a footnote explaining it, and the chips along the
 * bottom. The demo pilot (./demo) is losing behind all of it.
 *
 * `onPlay` fires on the click - the one moment a browser lets sound start -
 * and `onGone` once the art has faded.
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
    '--pink': INK.pink,
    '--cyan': INK.aqua,
    '--mint': INK.mint,
    '--violet': INK.lilac,
    '--glow': INK.peach,
    '--sun': INK.sun,
    '--zenith': INK.night,
    '--deep': INK.deep,
    '--ice': INK.ice,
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
      onAnimationEnd={event => {
        if (leaving && event.target === event.currentTarget) onGone()
      }}
    >
      <div className={styles.spine}>
        <span className={styles.spineText}>VAPORWAVE · NEON · 2D</span>
      </div>

      <div className={styles.body}>
        <div className={styles.header}>
          <span>KXB ARCADE</span>
          <span>{t('BEST {n}', { n: String(best).padStart(5, '0') })}</span>
        </div>
        <div className={styles.rule} />

        <h1 className={styles.title}>
          <span className={styles.word} data-text="PITY">
            <span className={styles.face}>PITY</span>
          </span>
          <span className={`${styles.word} ${styles.second}`} data-text="ASTEROID">
            <span className={styles.face}>ASTEROID</span>
          </span>
        </h1>

        <span className={styles.kana} lang="ja" aria-hidden="true">
          ピティ・アステロイド
        </span>

        <div className={styles.sticker} aria-hidden="true">
          <svg className={styles.burst} viewBox="0 0 100 100">
            <polygon points={BURST} fill={INK.mint} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          <span className={styles.stickerText}>
            {t('ROCKS')}
            <br />
            {t('WITH')}
            <br />
            {t('FEELINGS*')}
            <span className={styles.stickerSmall}>{t('they go around you')}</span>
          </span>
        </div>

        <div className={styles.foot}>
          <div className={styles.chips}>
            <button type="button" autoFocus className={styles.play} onClick={go} disabled={leaving}>
              {t('PLAY')}
            </button>
            <span className={styles.chip}>{t('TOUCH')}</span>
            <span className={styles.chip}>{t('KEYS')}</span>
            <span className={styles.chip}>{t('1 PLAYER')}</span>
          </div>
          <span className={styles.footnote}>{t('*lose a ship and the rocks go easy on you')}</span>
        </div>
      </div>
    </div>
  )
}
