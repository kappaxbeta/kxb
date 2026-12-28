'use client'

import { useEffect } from 'react'
import type { Buttons } from './runner'
import { t } from './german'
import styles from './controls.module.css'

/**
 * The hands: a keyboard, or buttons under your thumbs.
 *
 * Both write into the same `Buttons` the session reads once a tick - held
 * directions as booleans, and jump latched on the press so a tap shorter than
 * a frame still jumps. Arrows or WASD to run and climb; space, Z or K to
 * jump.
 *
 * The touch pad is drawn only where the primary pointer is coarse (the CSS
 * decides, not a hook, so there is no first frame with the wrong controls).
 * Every button holds on pointerdown and lets go on up, cancel or a lost
 * capture, so a thumb sliding off the glass does not leave you running into a
 * ring forever.
 */

type Key = 'left' | 'right' | 'up' | 'down'

const KEYS: Record<string, Key | 'jump'> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'jump',
  KeyZ: 'jump',
  KeyK: 'jump',
}

function press(buttons: Buttons, key: Key | 'jump', down: boolean): void {
  if (key === 'jump') {
    if (down) buttons.jump = true
  } else {
    buttons[key] = down
  }
}

export function Controls({
  buttons,
  enabled,
  onGesture,
}: {
  buttons: Buttons
  enabled: boolean
  onGesture: () => void
}) {
  useEffect(() => {
    if (!enabled) return
    const down = (event: KeyboardEvent) => {
      const key = KEYS[event.code]
      if (!key) return
      event.preventDefault()
      if (event.repeat && key === 'jump') return
      onGesture()
      press(buttons, key, true)
    }
    const up = (event: KeyboardEvent) => {
      const key = KEYS[event.code]
      if (key) press(buttons, key, false)
    }
    const blur = () => {
      buttons.left = buttons.right = buttons.up = buttons.down = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      blur()
    }
  }, [buttons, enabled, onGesture])

  if (!enabled) return null

  const hold = (key: Key | 'jump', label: string, glyph: string, className: string) => (
    <button
      type="button"
      aria-label={label}
      className={`${styles.button} ${className}`}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        onGesture()
        press(buttons, key, true)
      }}
      onPointerUp={() => press(buttons, key, false)}
      onPointerCancel={() => press(buttons, key, false)}
      onLostPointerCapture={() => press(buttons, key, false)}
      onContextMenu={(event) => event.preventDefault()}
    >
      {glyph}
    </button>
  )

  return (
    <div className={`${styles.pad} font-pixel`}>
      <div className={styles.cluster}>
        {hold('left', t('Run left'), '◀', styles.wide)}
        {hold('right', t('Run right'), '▶', styles.wide)}
      </div>
      <div className={styles.cluster}>
        <div className={styles.stack}>
          {hold('up', t('Climb up'), '▲', styles.small)}
          {hold('down', t('Climb down'), '▼', styles.small)}
        </div>
        {hold('jump', t('Jump'), t('JUMP'), styles.jump)}
      </div>
    </div>
  )
}
