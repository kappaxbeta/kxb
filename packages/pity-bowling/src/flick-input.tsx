'use client'

import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import * as THREE from 'three'
import type { Game } from './game'
import { BALL_RADIUS } from './lane'
import { aim, bowl, setKeySpin, type Session } from './session'
import { bowlStraight, flick, type Sample } from './throw'

/**
 * The screen's way of bowling: one gesture, finger or mouse.
 *
 * Put your finger down and the ball comes to it - it sits on the foul line
 * under wherever you are pointing, so lining up is just sliding sideways. Then
 * flick upward and let go: the flick is the throw (see ./throw). A drag that
 * ends without a flick just leaves the ball where you put it, so there is no
 * way to bowl by accident while lining up.
 *
 * The same thing works on a phone and a laptop because it is the same gesture
 * on both; the canvas carries `touch-action: none` (set by the page) so the
 * browser does not take the swipe for a scroll.
 *
 * Keys, too, for anybody who would rather: ← → slide, A D dial the hook,
 * space or enter bowls straight at a steady pace.
 */

const RAY = new THREE.Raycaster()
const POINT = new THREE.Vector2()
const PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BALL_RADIUS)
const HIT = new THREE.Vector3()

/** Where on the foul line a screen point is. */
function lineUp(event: PointerEvent, element: HTMLElement, camera: THREE.Camera): number | null {
  const rect = element.getBoundingClientRect()
  POINT.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
  RAY.setFromCamera(POINT, camera)
  return RAY.ray.intersectPlane(PLANE, HIT) ? HIT.x : null
}

export function FlickInput({
  session,
  enabled,
  onGame,
  onSpin,
  onGesture,
}: {
  session: Session
  enabled: boolean
  onGame: (game: Game) => void
  onSpin: (spin: number) => void
  /** Any input at all - the moment the browser lets audio start. */
  onGesture: () => void
}) {
  const element = useThree((state) => state.gl.domElement)
  const camera = useThree((state) => state.camera)

  useEffect(() => {
    if (!enabled) return
    let samples: Sample[] = []
    let pointer: number | null = null
    /** The foul-line x under the finger when it went down, and the ball's x then. */
    let grabbedAt = 0
    let ballAt = 0

    const down = (event: PointerEvent) => {
      onGesture()
      if (session.vr || session.game.phase !== 'ready' || pointer != null) return
      pointer = event.pointerId
      element.setPointerCapture(event.pointerId)
      samples = [{ t: event.timeStamp, x: event.clientX, y: event.clientY }]
      grabbedAt = lineUp(event, element, camera) ?? session.aimX
      ballAt = session.aimX
    }

    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return
      samples.push({ t: event.timeStamp, x: event.clientX, y: event.clientY })
      if (samples.length > 90) samples.shift()
      // Relative, not absolute: the ball keeps its offset from the finger, so
      // touching beside it does not make it jump.
      const now = lineUp(event, element, camera)
      if (now != null) aim(session, ballAt + (now - grabbedAt))
    }

    const up = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return
      pointer = null
      // Lifting a finger reports where it already was, later. Counting that as
      // a sample would make the flick look like it stopped before letting go.
      const previous = samples[samples.length - 1]
      if (!previous || previous.x !== event.clientX || previous.y !== event.clientY) {
        samples.push({ t: event.timeStamp, x: event.clientX, y: event.clientY })
      }
      const launch = flick(samples, element.clientHeight || window.innerHeight, session.aimX)
      samples = []
      if (!launch) return
      const game = bowl(session, launch)
      if (game) onGame(game)
    }

    const key = (event: KeyboardEvent) => {
      if (session.vr || event.target instanceof HTMLInputElement) return
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        onGesture()
        aim(session, session.aimX + (event.key === 'ArrowLeft' ? -0.025 : 0.025))
        event.preventDefault()
      } else if (event.key === 'a' || event.key === 'd') {
        setKeySpin(session, Math.round((session.keySpin + (event.key === 'a' ? -0.1 : 0.1)) * 10) / 10)
        onSpin(session.keySpin)
      } else if ((event.key === ' ' || event.key === 'Enter') && session.game.phase === 'ready') {
        onGesture()
        event.preventDefault()
        const game = bowl(session, bowlStraight(session.aimX, session.keySpin))
        if (game) onGame(game)
      }
    }

    element.addEventListener('pointerdown', down)
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerup', up)
    element.addEventListener('pointercancel', up)
    window.addEventListener('keydown', key)
    return () => {
      element.removeEventListener('pointerdown', down)
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerup', up)
      element.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', key)
    }
  }, [enabled, element, camera, session, onGame, onSpin, onGesture])

  return null
}
