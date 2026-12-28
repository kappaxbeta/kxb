'use client'

import { useState, type PointerEvent, type ReactNode } from 'react'

import styles from './bowling.module.css'
import { t } from './german'

/**
 * The cover: a foil trading card floating over the live lane.
 *
 * The lane is already running behind it - the rainbow flowing, the pins up -
 * so the first thing you see is the game, dimmed, with its name in front. The
 * card tilts toward the pointer and its foil slides as it does, the same trick
 * as the panels beside the lane, so the cover and the room are one material.
 *
 * The same card is reused for the final sheet, with a score in place of the
 * emblem. `onPress` fires on the click itself - the one moment a browser
 * will let sound start - and `onGo` once the card has faded away.
 */
export function Cover({
  children,
  action,
  onPress,
  onGo,
}: {
  children: ReactNode
  action: string
  onPress: () => void
  onGo: () => void
}) {
  const [leaving, setLeaving] = useState(false)
  const [tilt, setTilt] = useState({ x: 0, y: 0 })

  const lean = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setTilt({
      x: ((e.clientX - r.left) / r.width - 0.5) * 2,
      y: ((e.clientY - r.top) / r.height - 0.5) * 2,
    })
  }

  const style = {
    '--rx': `${tilt.x * 9}deg`,
    '--ry': `${-tilt.y * 9}deg`,
    '--fx': `${tilt.x * -12}%`,
    '--fy': `${tilt.y * -12}%`,
  } as React.CSSProperties

  return (
    <div
      className={styles.cover}
      data-leaving={leaving || undefined}
      onPointerMove={lean}
      onAnimationEnd={e => {
        if (leaving && e.target === e.currentTarget) onGo()
      }}
    >
      <div className={styles.card} style={style}>
        {children}
        <button type="button" className={styles.play} autoFocus onClick={() => {
            onPress()
            setLeaving(true)
          }}>
          {action}
        </button>
      </div>
    </div>
  )
}

/** The title block: who made it and what it is, the name, the 2D badge. */
export function CoverTitle() {
  return (
    <>
      {/* Two lines on purpose: who, then what. Left to wrap, it broke mid-phrase. */}
      <span className={styles.coverKicker}>
        <span className={styles.kickerLine}>
          <strong className={styles.coverBy}>kxb.team</strong> {t('presents')}
        </span>
        <span className={styles.kickerLine}>{t('a holographic bowling')}</span>
      </span>
      <h1 className={styles.coverTitle}>
        <span className={styles.holoText}>Pity</span>
        <span className={styles.holoText}>Bowling</span>
        <span className={styles.coverTwoD}>2D</span>
      </h1>
    </>
  )
}

/**
 * The emblem: one pin, one ball, a rainbow arc between them.
 *
 * Drawn here as SVG rather than on the canvas so the cover is sharp before the
 * first frame and needs nothing to load.
 */
export function Emblem() {
  return (
    <svg className={styles.emblem} viewBox="0 0 160 160" aria-hidden="true">
      <defs>
        <linearGradient id="pb-rainbow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff5fd2" />
          <stop offset="0.25" stopColor="#ffd36b" />
          <stop offset="0.5" stopColor="#7dffb2" />
          <stop offset="0.75" stopColor="#5fd8ff" />
          <stop offset="1" stopColor="#b47dff" />
        </linearGradient>
        <radialGradient id="pb-ball" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffe6fb" />
          <stop offset="0.35" stopColor="#ff7ad9" />
          <stop offset="0.7" stopColor="#6b5cff" />
          <stop offset="1" stopColor="#1d0b4d" />
        </radialGradient>
        <linearGradient id="pb-pin" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b9aedb" />
          <stop offset="0.4" stopColor="#ffffff" />
          <stop offset="1" stopColor="#c9bfe6" />
        </linearGradient>
      </defs>
      {/* The rainbow the ball came along. */}
      <path d="M18 132 C 30 70, 70 40, 132 30" fill="none" stroke="url(#pb-rainbow)" strokeWidth="9" strokeLinecap="round" opacity="0.9" />
      <path d="M18 132 C 30 70, 70 40, 132 30" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      {/* The pin, leaning: it has seen the ball. */}
      <g transform="translate(104 36) rotate(16)">
        <path
          d="M0 0 C 9 0, 10 12, 6 20 C 4 25, 4 28, 10 40 C 16 54, 16 72, 9 88 L -9 88 C -16 72, -16 54, -10 40 C -4 28, -4 25, -6 20 C -10 12, -9 0, 0 0 Z"
          fill="url(#pb-pin)"
          stroke="#fff"
          strokeWidth="1.5"
        />
        <rect x="-6" y="23" width="12" height="3" fill="#e0183c" />
        <rect x="-6.5" y="29" width="13" height="3" fill="#e0183c" />
      </g>
      {/* The ball. */}
      <circle cx="58" cy="104" r="34" fill="url(#pb-ball)" stroke="url(#pb-rainbow)" strokeWidth="3" />
      <circle cx="50" cy="92" r="4.5" fill="#12052e" opacity="0.85" />
      <circle cx="63" cy="90" r="4.5" fill="#12052e" opacity="0.85" />
      <circle cx="58" cy="106" r="5" fill="#12052e" opacity="0.85" />
      <ellipse cx="44" cy="86" rx="10" ry="6" fill="#fff" opacity="0.55" transform="rotate(-30 44 86)" />
      {/* Sparkles. */}
      {[
        [26, 40, 5],
        [140, 96, 4],
        [96, 140, 3.5],
      ].map(([x, y, s]) => (
        <path
          key={`${x}-${y}`}
          d={`M${x} ${y - s * 2} L${x + s * 0.5} ${y - s * 0.5} L${x + s * 2} ${y} L${x + s * 0.5} ${y + s * 0.5} L${x} ${y + s * 2} L${x - s * 0.5} ${y + s * 0.5} L${x - s * 2} ${y} L${x - s * 0.5} ${y - s * 0.5} Z`}
          fill="#fff"
        />
      ))}
    </svg>
  )
}
