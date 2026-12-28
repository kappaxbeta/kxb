'use client'

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { t } from '../german'
import type { Hands } from './hands'
import styles from './hud.module.css'

/**
 * Two thumbs: the left one slides to steer from wherever it lands, the right
 * one has two buttons. The gas looks after itself.
 */
const REACH = 58

function setThumb(hands: Hands, to: number | null): void {
  hands.thumb = to
}
function setHeld(hands: Hands, what: 'thumbDrift' | 'thumbUse', on: boolean): void {
  hands[what] = on
}
function setGlass(hands: Hands, on: boolean): void {
  hands.glass = on
}

export function Thumbs({ hands, armed }: { hands: Hands; armed: boolean }) {
  const from = useRef<{ id: number; x: number } | null>(null)
  const [knob, setKnob] = useState<{ x: number; y: number; off: number } | null>(null)

  useEffect(() => {
    setGlass(hands, true)
    return () => setGlass(hands, false)
  }, [hands])

  const hold = (what: 'thumbDrift' | 'thumbUse') => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId)
      setHeld(hands, what, true)
    },
    onPointerUp: () => setHeld(hands, what, false),
    onPointerCancel: () => setHeld(hands, what, false),
    onContextMenu: (event: React.MouseEvent) => event.preventDefault(),
  })
  const letGo = () => {
    from.current = null
    setThumb(hands, null)
    setKnob(null)
  }

  return (
    <div className={styles.glass}>
      <div
        className={styles.steer}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          from.current = { id: event.pointerId, x: event.clientX }
          const box = event.currentTarget.getBoundingClientRect()
          setThumb(hands, 0)
          setKnob({ x: event.clientX - box.left, y: event.clientY - box.top, off: 0 })
        }}
        onPointerMove={(event) => {
          const start = from.current
          if (!start || start.id !== event.pointerId) return
          const off = Math.max(-1, Math.min(1, (event.clientX - start.x) / REACH))
          setThumb(hands, off)
          setKnob((was) => was && { ...was, off })
        }}
        onPointerUp={letGo}
        onPointerCancel={letGo}
      >
        {knob ? (
          <span className={styles.knob} style={{ left: knob.x, top: knob.y }}>
            <i style={{ transform: `translateX(${knob.off * 38}px)` }} />
          </span>
        ) : (
          <span className={styles.steerHint}>{t('SLIDE TO STEER')}</span>
        )}
      </div>
      <button type="button" className={`${styles.pad} ${styles.padUse}`} data-armed={armed || undefined} {...hold('thumbUse')}>
        {t('ITEM')}
      </button>
      <button type="button" className={`${styles.pad} ${styles.padDrift}`} {...hold('thumbDrift')}>
        {t('DRIFT')}
      </button>
    </div>
  )
}
