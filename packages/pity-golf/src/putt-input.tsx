'use client'

import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import * as THREE from 'three'
import { BALL_RADIUS } from './hole'
import { putt, toggleOverview, type Session } from './session'
import { height } from './terrain'

/**
 * Hands: a slingshot, on any screen.
 *
 * Put a finger (or the mouse) down near the ball and pull back: the ball
 * goes the opposite way, harder the further you pull, and letting go is the
 * putt. Pull back less than a nudge and nothing happens, so lining up is
 * free. Put it down anywhere else and dragging turns the camera round the
 * ball (and tilts it, vertically); two fingers pinch to zoom, as does the
 * wheel.
 *
 * The pull is read in screen space and turned into a ground direction with
 * the camera's own heading, so "pull straight down" is always "putt straight
 * up the screen", whatever the hills are doing.
 *
 * Keys: ← → turn, ↑ ↓ set the power, space or enter putts, M the map.
 */

const BALL = new THREE.Vector3()
const FORWARD = new THREE.Vector3()

type Drag = {
  id: number
  kind: 'putt' | 'orbit'
  x: number
  y: number
  lastX: number
  lastY: number
}

export function PuttInput({
  session,
  enabled,
  onChange,
  onGesture,
}: {
  session: Session
  enabled: boolean
  /** Something the HUD shows may have changed. */
  onChange: () => void
  /** Any input at all: the moment audio may start. */
  onGesture: () => void
}) {
  const element = useThree((state) => state.gl.domElement)
  const camera = useThree((state) => state.camera)

  useEffect(() => {
    if (!enabled) return
    const pointers = new Map<number, { x: number; y: number }>()
    let drag: Drag | null = null
    let pinch = 0
    let keyPower = 0.45

    const reach = () => Math.min(element.clientWidth, element.clientHeight)

    /** The ball's position on screen, in CSS pixels. */
    const ballOnScreen = () => {
      const { ball, hole } = session
      BALL.set(ball.x, height(hole, ball.x, ball.z) + BALL_RADIUS, ball.z).project(camera)
      return {
        x: ((BALL.x + 1) / 2) * element.clientWidth,
        y: ((1 - BALL.y) / 2) * element.clientHeight,
      }
    }

    /** Screen pull → ground direction and power. */
    const aimFrom = (dx: number, dy: number) => {
      camera.getWorldDirection(FORWARD)
      const yaw = Math.atan2(FORWARD.z, FORWARD.x)
      const fx = Math.cos(yaw)
      const fz = Math.sin(yaw)
      // Screen right on the ground is (-fz, fx); a pull down-screen is a putt up-screen.
      session.aim.dx = -(-fz * dx) + fx * dy
      session.aim.dz = -(fx * dx) + fz * dy
      session.aim.power = Math.min(1, Math.hypot(dx, dy) / (reach() * 0.32))
      session.aim.active = true
    }

    const local = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }

    const down = (event: PointerEvent) => {
      onGesture()
      const at = local(event)
      pointers.set(event.pointerId, at)
      element.setPointerCapture(event.pointerId)
      if (pointers.size === 2) {
        // Second finger: whatever the first was doing becomes a pinch.
        if (drag?.kind === 'putt') session.aim.active = false
        drag = null
        const [a, b] = [...pointers.values()]
        pinch = Math.hypot(a.x - b.x, a.y - b.y)
        return
      }
      if (drag) return
      const ball = ballOnScreen()
      const nearBall = Math.hypot(at.x - ball.x, at.y - ball.y) < Math.max(70, reach() * 0.2)
      const kind = nearBall && session.phase === 'aim' && !session.overview ? 'putt' : 'orbit'
      drag = {
        id: event.pointerId,
        kind,
        x: at.x,
        y: at.y,
        lastX: at.x,
        lastY: at.y,
      }
    }

    const move = (event: PointerEvent) => {
      if (!pointers.has(event.pointerId)) return
      const at = local(event)
      pointers.set(event.pointerId, at)
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        const spread = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinch > 0) session.zoom = Math.min(2.4, Math.max(0.55, (session.zoom * pinch) / spread))
        pinch = spread
        return
      }
      if (!drag || drag.id !== event.pointerId) return
      if (drag.kind === 'putt') {
        aimFrom(at.x - drag.x, at.y - drag.y)
      } else {
        session.yaw += (at.x - drag.lastX) * 0.008
        session.pitch = Math.min(1.25, Math.max(0.15, session.pitch + (at.y - drag.lastY) * 0.004))
      }
      drag.lastX = at.x
      drag.lastY = at.y
    }

    const up = (event: PointerEvent) => {
      pointers.delete(event.pointerId)
      if (pointers.size < 2) pinch = 0
      if (!drag || drag.id !== event.pointerId) return
      const finished = drag
      drag = null
      if (finished.kind !== 'putt') return
      const { aim } = session
      const fire = aim.active && aim.power > 0.04
      aim.active = false
      if (fire && putt(session, aim.dx, aim.dz, aim.power)) onChange()
    }

    const cancel = (event: PointerEvent) => {
      pointers.delete(event.pointerId)
      if (drag?.id === event.pointerId) {
        drag = null
        session.aim.active = false
      }
    }

    const wheel = (event: WheelEvent) => {
      event.preventDefault()
      session.zoom = Math.min(2.4, Math.max(0.55, session.zoom * Math.exp(event.deltaY * 0.001)))
    }

    const keyAim = () => {
      session.aim.dx = Math.cos(session.yaw)
      session.aim.dz = Math.sin(session.yaw)
      session.aim.power = keyPower
      session.aim.active = session.phase === 'aim'
    }

    const key = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.metaKey || event.ctrlKey) return
      const k = event.key
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        session.yaw += k === 'ArrowLeft' ? -0.035 : 0.035
        keyAim()
      } else if (k === 'ArrowUp' || k === 'ArrowDown') {
        keyPower = Math.min(1, Math.max(0.05, keyPower + (k === 'ArrowUp' ? 0.03 : -0.03)))
        keyAim()
      } else if (k === ' ' || k === 'Enter') {
        if (session.phase === 'aim' && putt(session, Math.cos(session.yaw), Math.sin(session.yaw), keyPower)) onChange()
      } else if (k === 'm' || k === 'M') {
        toggleOverview(session)
        onChange()
      } else return
      onGesture()
      event.preventDefault()
    }

    element.addEventListener('pointerdown', down)
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerup', up)
    element.addEventListener('pointercancel', cancel)
    element.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    return () => {
      element.removeEventListener('pointerdown', down)
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerup', up)
      element.removeEventListener('pointercancel', cancel)
      element.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
      session.aim.active = false
    }
  }, [enabled, element, camera, session, onChange, onGesture])

  return null
}
