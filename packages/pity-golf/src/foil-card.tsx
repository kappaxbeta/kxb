'use client'

import { useState, type PointerEvent, type ReactNode } from 'react'
import styles from './golf.module.css'

/**
 * A foil trading card floating over the live course: the scorecard. (The
 * cover was one too, before it became box art - see ./cover.)
 *
 * It tilts toward the pointer and its foil slides as it does - pity
 * bowling's 2D card, in a sunset print. `leaving` fades the whole sheet away
 * and calls `onGone` when it has.
 */
export function FoilCard({
  children,
  leaving = false,
  onGone,
}: {
  children: ReactNode
  leaving?: boolean
  onGone?: () => void
}) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 })

  const lean = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    setTilt({
      x: ((event.clientX - rect.left) / rect.width - 0.5) * 2,
      y: ((event.clientY - rect.top) / rect.height - 0.5) * 2,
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
      className={`${styles.cover} font-pixel`}
      data-leaving={leaving || undefined}
      onPointerMove={lean}
      onAnimationEnd={(event) => {
        if (leaving && event.target === event.currentTarget) onGone?.()
      }}
    >
      <div className={styles.card} style={style}>
        {children}
      </div>
    </div>
  )
}
