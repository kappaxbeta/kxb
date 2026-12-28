'use client'

import { useEffect, useRef, useState, type PointerEvent as Touch } from 'react'
import { t } from '../german'
import { becomeThumbs, letGo, steerWith, turn, type Hands } from './hands'
import styles from './thumbs.module.css'

/**
 * The same hands, on glass.
 *
 * One thumb plays the game. The left of the screen is a stick that appears
 * under it, and it steers: up walks, sideways turns. The gun aims up and down
 * and fires by itself (./assist), and low steps are hopped (./hop), so the
 * other thumb has only the buttons - for when you know better.
 *
 * It was two sticks, one to walk and one to look, and that was a person short:
 * two thumbs cannot walk, look and shoot. Dragging on the right still looks,
 * for whoever wants it.
 */

const REACH = 52

export function Thumbs({ hands, onGesture }: { hands: Hands; onGesture: () => void }) {
  const [stick, setStick] = useState<{ x: number; y: number } | null>(null)
  const knob = useRef<HTMLSpanElement>(null)
  const legs = useRef<{ id: number; x: number; y: number } | null>(null)
  const eyes = useRef<{ id: number; x: number; y: number } | null>(null)

  useEffect(() => () => letGo(hands), [hands])

  const touched = () => {
    becomeThumbs(hands, true)
    onGesture()
  }

  const plant = (event: Touch<HTMLDivElement>) => {
    if (legs.current) return
    touched()
    event.currentTarget.setPointerCapture(event.pointerId)
    const box = event.currentTarget.getBoundingClientRect()
    legs.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    setStick({ x: event.clientX - box.left, y: event.clientY - box.top })
  }
  const lean = (event: Touch<HTMLDivElement>) => {
    const from = legs.current
    if (from?.id !== event.pointerId) return
    const dx = event.clientX - from.x
    const dy = event.clientY - from.y
    const long = Math.hypot(dx, dy) || 1
    const out = Math.min(1, long / REACH)
    steerWith(hands, out < 0.14 ? 0 : (dx / long) * out, out < 0.14 ? 0 : (dy / long) * out)
    if (knob.current) knob.current.style.transform = `translate(${(dx / long) * out * REACH}px, ${(dy / long) * out * REACH}px)`
  }
  const lift = (event: Touch<HTMLDivElement>) => {
    if (legs.current?.id !== event.pointerId) return
    legs.current = null
    steerWith(hands, 0, 0)
    setStick(null)
  }

  const look = (event: Touch<HTMLDivElement>) => {
    if (eyes.current) return
    touched()
    event.currentTarget.setPointerCapture(event.pointerId)
    eyes.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    looking(hands, true)
  }
  const glance = (event: Touch<HTMLDivElement>) => {
    const from = eyes.current
    if (from?.id !== event.pointerId) return
    turn(hands, event.clientX - from.x, event.clientY - from.y, 2.7)
    from.x = event.clientX
    from.y = event.clientY
  }
  const blink = (event: Touch<HTMLDivElement>) => {
    if (eyes.current?.id !== event.pointerId) return
    eyes.current = null
    looking(hands, false)
  }

  return (
    <div className={`${styles.pad} font-pixel`} data-thumbs>
      <div
        className={styles.legs}
        onPointerDown={plant}
        onPointerMove={lean}
        onPointerUp={lift}
        onPointerCancel={lift}
        onLostPointerCapture={lift}
      >
        <div className={`${styles.stick} ${stick ? '' : styles.resting}`} style={stick ? { left: stick.x, top: stick.y } : undefined}>
          <span ref={knob} key={stick ? 'held' : 'free'} className={styles.knob} />
        </div>
      </div>
      <div
        className={styles.eyes}
        onPointerDown={look}
        onPointerMove={glance}
        onPointerUp={blink}
        onPointerCancel={blink}
        onLostPointerCapture={blink}
      />
      <Button label={t('Fire')} className={styles.fire} onHold={(on) => pull(hands, on)} onGesture={touched}>
        {t('FIRE')}
      </Button>
      <Button label={t('Jump')} className={styles.jump} onHold={(on) => on && hop(hands)} onGesture={touched}>
        {t('JUMP')}
      </Button>
      <Button label={t('Other gun')} className={styles.swap} onHold={(on) => on && other(hands)} onGesture={touched}>
        {t('GUN')}
      </Button>
    </div>
  )
}

function looking(hands: Hands, on: boolean): void {
  hands.looking = on
}
function pull(hands: Hands, on: boolean): void {
  hands.fire = on
}
function hop(hands: Hands): void {
  hands.jump = true
}
function other(hands: Hands): void {
  hands.swap = true
}

function Button({
  label,
  className,
  onHold,
  onGesture,
  children,
}: {
  label: string
  className: string
  onHold: (on: boolean) => void
  onGesture: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`${styles.button} ${className}`}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        onGesture()
        onHold(true)
      }}
      onPointerUp={() => onHold(false)}
      onPointerCancel={() => onHold(false)}
      onLostPointerCapture={() => onHold(false)}
      onContextMenu={(event) => event.preventDefault()}
    >
      {children}
    </button>
  )
}
