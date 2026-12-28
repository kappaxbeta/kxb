'use client'

import { useState } from 'react'
import styles from './box-art.module.css'
import { t } from './german'
import { COLOURWAYS, SKY } from './palette'

/**
 * The cover, as arcade box art laid over the course that is already playing.
 *
 * Pity bowling's box in a sunset: a striped spine down the left edge, KXB
 * ARCADE and the course code across the top, the title too big for the
 * screen with a pixel extrusion under it, a starburst sticker making a
 * promise and a footnote taking it back, and the chips along the bottom. The
 * demo golfer (./demo) plays the first hole behind all of it.
 *
 * The colours come from the palette as custom properties, so the CSS module
 * draws with the same pink the course does. `onPlay` fires on the click (the
 * moment sound may start); `onGone` once the art has faded.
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

export function Cover({
  code,
  onPlay,
  onGone,
  onReroll,
}: {
  code: string
  onPlay: () => void
  onGone: () => void
  onReroll: () => void
}) {
  const [leaving, setLeaving] = useState(false)
  const [colours] = COLOURWAYS
  const palette = {
    '--pink': colours.edge,
    '--cyan': colours.contour,
    '--violet': colours.grid,
    '--glow': SKY.glow,
    '--sun': SKY.sunTop,
    '--zenith': SKY.zenith,
    '--deep': colours.base,
    '--ice': '#d7fbff',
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
        <span className={styles.spineText}>{t('NEON · SUNSET · 9 HOLE')}</span>
      </div>

      <div className={styles.body}>
        <div className={styles.header}>
          <span>KXB ARCADE</span>
          <span className={styles.course}>
            {t('COURSE {code}', { code })}
            <button type="button" className={styles.reroll} onClick={onReroll} aria-label={t('Grow a new course')}>
              ↻
            </button>
          </span>
        </div>
        <div className={styles.rule} />

        <h1 className={styles.title}>
          <span className={styles.word} data-text="PITY">
            <span className={styles.face}>PITY</span>
          </span>
          <span className={`${styles.word} ${styles.indent}`} data-text="GOLF">
            <span className={styles.face}>GOLF</span>
          </span>
        </h1>

        <div className={styles.sticker} aria-hidden="true">
          <svg className={styles.burst} viewBox="0 0 100 100">
            <polygon points={BURST} fill={colours.edge} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          <span className={styles.stickerText}>
            {t('MERCY')}
            <br />
            {t('INCLUDED*')}
            <span className={styles.stickerSmall}>{t('missed? the hole cares')}</span>
          </span>
        </div>

        <div className={styles.foot}>
          <div className={styles.chips}>
            <button type="button" autoFocus className={styles.play} onClick={go}>
              {t('PLAY')}
            </button>
            <span className={styles.chip}>{t('TOUCH')}</span>
            <span className={styles.chip}>{t('9 HOLES')}</span>
            <span className={styles.chip}>{t('1 PLAYER')}</span>
          </div>
          <span className={styles.footnote}>{t('*the cup grows every time you miss')}</span>
        </div>
      </div>
    </div>
  )
}
