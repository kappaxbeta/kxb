'use client'

import { useState } from 'react'
import styles from './box-art.module.css'
import { t } from './german'
import { NEON, VOID } from './palette'

/**
 * The cover, as arcade box art laid over the maze that is already being
 * played.
 *
 * Pity golf's box, on purpose - the series should look like a series on the
 * shelf: a striped spine, KXB ARCADE and the maze code across the top, the
 * title too big for the screen with a pixel extrusion under it, a starburst
 * making a promise and a footnote taking it back, chips along the bottom. What
 * changes is the print: holographic foil instead of a sunset. The autopilot
 * (./autopilot) plays the maze behind all of it.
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

const PALETTE = {
  '--pink': NEON.pink,
  '--cyan': NEON.cyan,
  '--violet': NEON.violet,
  '--mint': NEON.mint,
  '--sun': NEON.sun,
  '--glow': NEON.glow,
  '--zenith': VOID.zenith,
  '--deep': VOID.deep,
  '--ice': NEON.ice,
} as React.CSSProperties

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
        <span className={styles.spineText}>{t('HYPERWAVE · HOLO · MAZE')}</span>
      </div>

      <div className={styles.body}>
        <div className={styles.header}>
          <span>KXB ARCADE</span>
          <span className={styles.course}>
            {t('MAZE {code}', { code })}
            <button type="button" className={styles.reroll} onClick={onReroll} aria-label={t('Grow a new maze')}>
              ↻
            </button>
          </span>
        </div>
        <div className={styles.rule} />

        <h1 className={styles.title}>
          <span className={styles.word} data-text="PITY">
            <span className={styles.face}>PITY</span>
          </span>
          <span className={`${styles.word} ${styles.indent}`} data-text="PICKER">
            <span className={styles.face}>PICKER</span>
          </span>
        </h1>

        <div className={styles.sticker} aria-hidden="true">
          <svg className={styles.burst} viewBox="0 0 100 100">
            <polygon points={BURST} fill={NEON.cyan} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          <span className={styles.stickerText}>
            {t('THEY FEEL')}
            <br />
            {t('BAD*')}
            <span className={styles.stickerSmall}>{t('caught? the glitches care')}</span>
          </span>
        </div>

        <div className={styles.foot}>
          <div className={styles.chips}>
            <button type="button" autoFocus className={styles.play} onClick={go}>
              {t('PLAY')}
            </button>
            <span className={styles.chip}>{t('SWIPE')}</span>
            <span className={styles.chip}>{t('∞ MAZES')}</span>
            <span className={styles.chip}>{t('1 PLAYER')}</span>
          </div>
          <span className={styles.footnote}>{t('*every catch makes them a little kinder')}</span>
        </div>
      </div>
    </div>
  )
}
