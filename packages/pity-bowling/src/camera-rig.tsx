'use client'

import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { HEAD_PIN_Z } from './lane'
import type { Session } from './session'

/**
 * Where a screen player looks from.
 *
 * Four shots, eased between. Lining up: behind the foul line, high enough to
 * see the arrows, leaning a little toward where the ball is. Rolling: riding
 * behind the ball until it is two-thirds of the way down, then letting it go
 * and settling low beside the deck - you want to see the crash from close,
 * not chase the ball into the pit. The sweep holds on the deck. And the cover
 * is a slow drift around the portal at the far end while the lane bowls itself.
 *
 * Never in a headset: there the camera is your head, and a rig writing to it
 * would be fighting the person wearing it. `<XROrigin>` parents the camera in
 * a session, and this simply stops.
 */

const EYE = new THREE.Vector3()
const LOOK = new THREE.Vector3()
const LOOKING = new THREE.Vector3(0, 0, -18)

function frame(camera: THREE.Camera, session: Session, cover: boolean, seconds: number, delta: number): void {
  const { game, world } = session
  const ball = world.ball
  let ease = 2.6

  if (cover) {
    const t = seconds
    EYE.set(Math.sin(t * 0.17) * 1.7, 0.55 + Math.sin(t * 0.23) * 0.25, HEAD_PIN_Z + 4.2 + Math.sin(t * 0.11) * 2.2)
    LOOK.set(0, 0.35, HEAD_PIN_Z - 0.3)
    ease = 1.5
  } else if (game.phase === 'ready' || game.phase === 'over') {
    EYE.set(session.aimX * 0.6, 1.5, 3.1)
    LOOK.set(session.aimX * 0.15, 0, -16)
  } else if (game.phase === 'rolling' && ball.z > HEAD_PIN_Z + 6) {
    EYE.set(ball.x * 0.6, 0.9, ball.z + 2.6)
    LOOK.set(ball.x * 0.3, 0.1, ball.z - 9)
    ease = 6
  } else {
    EYE.set(0.25, 0.75, HEAD_PIN_Z + 3.1)
    LOOK.set(0, 0.15, HEAD_PIN_Z - 0.45)
    ease = 3
  }

  const k = 1 - Math.exp(-delta * ease)
  camera.position.lerp(EYE, k)
  LOOKING.lerp(LOOK, k)
  camera.lookAt(LOOKING)
}

/** Portrait phones see a narrow slice; open the lens up so the lane still fits. */
function lens(camera: THREE.PerspectiveCamera, aspect: number): void {
  const fov = aspect < 1 ? 64 : 50
  if (camera.fov !== fov) {
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
}

export function CameraRig({ session, cover }: { session: Session; cover: boolean }) {
  const size = useThree((state) => state.size)
  useFrame((state, delta) => {
    if (session.vr) return
    const camera = state.camera as THREE.PerspectiveCamera
    lens(camera, size.width / Math.max(1, size.height))
    frame(camera, session, cover, state.clock.elapsedTime, Math.min(delta, 0.1))
  })
  return null
}
