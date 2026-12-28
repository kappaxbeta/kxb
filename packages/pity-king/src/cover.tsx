'use client'

import { useState } from 'react'
import styles from './box-art.module.css'
import type { Look } from './camera-rig'
import { t } from './german'
import { HOLO } from './palette'

/**
 * The cover, as arcade box art laid over the tower that is already playing.
 *
 * Pity Golf's box, after dark: a striped holographic spine down the left
 * edge, KXB ARCADE and the tower code across the top, the title too big for
 * the screen with a pixel extrusion and a ghost out of register, a starburst
 * sticker making a promise and a footnote taking it back, and the chips along
 * the bottom. The demo climber (./autopilot) plays the first tower behind it,
 * the camera turning slowly round it.
 *
 * One chip is a button: 2D / 3D picks how you will look at the tower once you
 * press play, and it is the same setting the HUD toggles.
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

const PALETTE = {
  '--pink': HOLO.pink,
  '--cyan': HOLO.cyan,
  '--violet': HOLO.violet,
  '--glow': HOLO.mint,
  '--sun': HOLO.gold,
  '--zenith': HOLO.void,
  '--deep': HOLO.deep,
  '--ice': HOLO.ice,
} as React.CSSProperties

export function Cover({
  code,
  look,
  onLook,
  onPlay,
  onGone,
  onReroll,
}: {
  code: string
  look: Look
  onLook: () => void
  onPlay: () => void
  onGone: () => void
  onReroll: () => void
}) {
  const [leaving, setLeaving] = useState(false)

  const go = () => {
    onPlay()
    setLeaving(true)
    // The fade's own end is the signal; this is for a page too busy to deliver it.
    window.setTimeout(onGone, 900)
  }

  return (
    <div
      className={`${styles.art} font-pixel`}
      style={PALETTE}
      data-leaving={leaving || undefined}
      onAnimationEnd={(event) => {
        if (leaving && event.target === event.currentTarget) onGone()
      }}
    >
      <div className={styles.spine}>
        <span className={styles.spineText}>{t('HOLO · HYPERWAVE · 3 TOWERS')}</span>
      </div>

      <div className={styles.body}>
        <div className={styles.header}>
          <span>KXB ARCADE</span>
          <span className={styles.course}>
            {t('TOWERS {code}', { code })}
            <button type="button" className={styles.reroll} onClick={onReroll} aria-label={t('Grow new towers')}>
              ↻
            </button>
          </span>
        </div>
        <div className={styles.rule} />

        <h1 className={styles.title}>
          <span className={styles.word} data-text="PITY">
            <span className={styles.face}>PITY</span>
          </span>
          <span className={`${styles.word} ${styles.indent}`} data-text="KING">
            <span className={styles.face}>KING</span>
          </span>
        </h1>

        <div className={styles.sticker} aria-hidden="true">
          <svg className={styles.burst} viewBox="0 0 100 100">
            <polygon points={BURST} fill={HOLO.pink} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          <span className={styles.stickerText}>
            {t('LONG LIVE')}
            <br />
            {t('YOU*')}
            <span className={styles.stickerSmall}>{t('fell? the king feels bad')}</span>
          </span>
        </div>

        <div className={styles.foot}>
          <div className={styles.chips}>
            <button type="button" autoFocus className={styles.play} onClick={go}>
              {t('PLAY')}
            </button>
            <button
              type="button"
              className={`${styles.chip} ${styles.chipButton}`}
              aria-pressed={look === '3d'}
              aria-label={t(look === '3d' ? 'Play it deep, in 3D' : 'Play it flat, in 2D')}
              onClick={onLook}
            >
              {look === '3d' ? '2D · [3D]' : '[2D] · 3D'}
            </button>
            <span className={styles.chip}>{t('3 TOWERS')}</span>
            <span className={styles.chip}>{t('1 PLAYER')}</span>
          </div>
          <span className={styles.footnote}>{t('*the rings slow down every time you fall')}</span>
        </div>
      </div>
    </div>
  )
}
