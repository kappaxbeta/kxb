'use client'

import { type RootState, useFrame } from '@react-three/fiber'
import { useState } from 'react'
import * as THREE from 'three'
import { BALL_RADIUS, type Hole } from './hole'
import type { Session } from './session'
import { height } from './terrain'

/**
 * Where you look from.
 *
 * Putting: low behind the ball, facing the way the fairway goes next (the
 * session resets that heading whenever the ball comes to rest; dragging
 * away from the ball turns it). Rolling: the same, but following the ball and
 * pulling back a little so you can see where it is going. The map: high over
 * the middle of the hole, the whole thing in frame. The cover: a slow circle
 * round the hole while the demo golfer plays it.
 *
 * Everything eases, and the eye never goes below the carpet - hills are
 * allowed to be taller than the camera's idea of "low".
 */

const EYE = new THREE.Vector3()
const LOOK = new THREE.Vector3()

function angleTowards(from: number, to: number, amount: number): number {
  const turn = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + turn * amount
}

type Eased = {
  yaw: number
  eye: THREE.Vector3
  look: THREE.Vector3
  primed: boolean
}

function frame(
  { camera, size, clock }: RootState,
  delta: number,
  hole: Hole,
  session: Session,
  cover: boolean,
  eased: Eased,
): void {
  const perspective = camera as THREE.PerspectiveCamera
  const portrait = size.width < size.height
  const fov = portrait ? 62 : 50
  if (perspective.fov !== fov) {
    perspective.fov = fov
    perspective.updateProjectionMatrix()
  }

  const { bounds } = hole
  const centreX = (bounds.minX + bounds.maxX) / 2
  const centreZ = (bounds.minZ + bounds.maxZ) / 2
  const span = Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ)
  const ball = session.ball
  let ease = 3

  eased.yaw = angleTowards(eased.yaw, session.yaw, 1 - Math.exp(-delta * 4))
  const fx = Math.cos(eased.yaw)
  const fz = Math.sin(eased.yaw)

  if (cover) {
    const t = clock.elapsedTime * 0.07
    const reach = span * 0.55 + 3
    EYE.set(centreX + Math.cos(t) * reach, 2.5 + span * 0.22, centreZ + Math.sin(t) * reach)
    LOOK.set(centreX, height(hole, centreX, centreZ), centreZ)
    ease = 1.5
  } else if (session.overview || session.phase === 'done') {
    const lift = span * (portrait ? 1.15 : 0.75) + 2
    EYE.set(centreX - fx * span * 0.35, lift, centreZ - fz * span * 0.35)
    LOOK.set(centreX, 0, centreZ)
    ease = 2.5
  } else {
    const rolling = session.phase === 'roll' || session.phase === 'fall'
    const target = session.phase === 'sunk' || session.phase === 'gimme' ? session.cupAt : ball
    const distance = (rolling ? 4.2 : 3.2) * session.zoom * (portrait ? 1.3 : 1)
    const pitch = session.pitch
    const ground = height(hole, target.x, target.z) + BALL_RADIUS
    LOOK.set(target.x + fx * 0.8, ground, target.z + fz * 0.8)
    EYE.set(
      target.x - fx * distance * Math.cos(pitch),
      ground + distance * Math.sin(pitch),
      target.z - fz * distance * Math.cos(pitch),
    )
    if (session.phase === 'sunk') {
      // A little victory circle round the cup.
      const swing = session.phaseTime * 0.5
      EYE.set(
        target.x - Math.cos(eased.yaw + swing) * distance,
        ground + distance * 0.6,
        target.z - Math.sin(eased.yaw + swing) * distance,
      )
    }
  }
  EYE.y = Math.max(EYE.y, height(hole, EYE.x, EYE.z) + 0.35)

  if (!eased.primed) {
    eased.eye.copy(EYE)
    eased.look.copy(LOOK)
    eased.primed = true
  }
  const amount = 1 - Math.exp(-delta * ease)
  eased.eye.lerp(EYE, amount)
  eased.look.lerp(LOOK, amount)
  camera.position.copy(eased.eye)
  camera.lookAt(eased.look)
}

export function CameraRig({ hole, session, cover }: { hole: Hole; session: Session; cover: boolean }) {
  const [eased] = useState<Eased>(() => ({
    yaw: session.yaw,
    eye: new THREE.Vector3(),
    look: new THREE.Vector3(),
    primed: false,
  }))
  useFrame((state, delta) => frame(state, delta, hole, session, cover, eased))
  return null
}
