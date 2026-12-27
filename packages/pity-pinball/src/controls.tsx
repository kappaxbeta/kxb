'use client'

import { useEffect, useState } from 'react'
import { inLane } from './physics'
import { setFlipper, setPlunger, type Session } from './session'

/**
 * The hands: keys on a laptop, thumbs on a phone.
 *
 * Keys are the ones every pinball game on a keyboard has taught people -
 * the two Shifts, the arrows, Z and slash - with Space or Down to draw the
 * plunger back and letting go to fire. On a touch screen the left half of the
 * glass is the left flipper and the right half the right one, any number of
 * fingers at once, and while a ball waits in the lane a thumb anywhere draws
 * the plunger instead.
 *
 * Each pointer remembers what it pressed, so a thumb that slides across the
 * middle keeps holding the flipper it started on - exactly what a thumb on
 * a real button does.
 */

const LEFT = new Set(['ShiftLeft', 'ArrowLeft', 'KeyZ', 'KeyA'])
const RIGHT = new Set(['ShiftRight', 'ArrowRight', 'Slash', 'KeyM', 'KeyL'])
// Up as well as Down: people reach for whichever arrow is left over, and a
// dead key on a game that answers to the other three reads as broken.
const PLUNGE = new Set(['Space', 'ArrowDown', 'ArrowUp', 'Enter', 'KeyS'])

type Held = 'left' | 'right' | 'plunger'

/** Which pointers hold what. Module-level mutators, see ./glow. */
function press(pointers: Map<number, Held>, session: Session, id: number, held: Held): void {
  pointers.set(id, held)
  if (held === 'plunger') setPlunger(session, true)
  else setFlipper(session, held, true)
}

function release(pointers: Map<number, Held>, session: Session, id: number): void {
  const held = pointers.get(id)
  if (!held) return
  pointers.delete(id)
  if ([...pointers.values()].includes(held)) return
  if (held === 'plunger') setPlunger(session, false)
  else setFlipper(session, held, false)
}

export function Controls({
  session,
  enabled,
  onGesture,
}: {
  session: Session
  enabled: boolean
  /** Called on the first touch or key: sound may only start from a gesture. */
  onGesture: () => void
}) {
  const [pointers] = useState(() => new Map<number, Held>())

  useEffect(() => {
    if (!enabled) return
    const down = (event: KeyboardEvent) => {
      const code = event.code
      if (!LEFT.has(code) && !RIGHT.has(code) && !PLUNGE.has(code)) return
      event.preventDefault()
      if (event.repeat) return
      onGesture()
      if (LEFT.has(code)) setFlipper(session, 'left', true)
      if (RIGHT.has(code)) setFlipper(session, 'right', true)
      if (PLUNGE.has(code)) setPlunger(session, true)
    }
    const up = (event: KeyboardEvent) => {
      const code = event.code
      if (LEFT.has(code)) setFlipper(session, 'left', false)
      if (RIGHT.has(code)) setFlipper(session, 'right', false)
      if (PLUNGE.has(code)) setPlunger(session, false)
    }
    // Losing focus mid-press would leave a flipper up forever.
    const blur = () => {
      setFlipper(session, 'left', false)
      setFlipper(session, 'right', false)
      setPlunger(session, false)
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
  }, [enabled, session, onGesture])

  if (!enabled) return null

  return (
    <div
      className="absolute inset-0"
      style={{ touchAction: 'none' }}
      onPointerDown={(event) => {
        onGesture()
        event.currentTarget.setPointerCapture(event.pointerId)
        const rect = event.currentTarget.getBoundingClientRect()
        const waiting = session.phase === 'plunge' && inLane(session.world) && session.autoLaunch == null
        const side = event.clientX - rect.left < rect.width / 2 ? 'left' : 'right'
        press(pointers, session, event.pointerId, waiting ? 'plunger' : side)
      }}
      onPointerUp={(event) => release(pointers, session, event.pointerId)}
      onPointerCancel={(event) => release(pointers, session, event.pointerId)}
      onContextMenu={(event) => event.preventDefault()}
    />
  )
}
