'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useState } from 'react'
import * as THREE from 'three'
import { glow } from './glow'
import type { Session } from './session'
import { at, TABLE_CENTRE } from './space'
import { ARCH, FIELD, LANE } from './table'

/**
 * Where you stand: at the front of the machine, looking down the glass.
 *
 * The whole table has to be on screen at once - a pinball player never loses
 * sight of the flippers - so the distance is *solved*, not chosen: for the
 * screen's shape, find the nearest the eye can be with every corner of the
 * table inside the frame. A phone held upright looks from higher up and
 * almost straight down, because a tall screen fits a long table that way; a
 * laptop looks from lower, more along the glass, and sees the backbox too.
 *
 * Bumpers and slings shake the view a little - the machine kicking - and the
 * look point leans a touch toward the ball. Behind the cover the eye drifts
 * slowly round the machine instead.
 */

const FOV = 42
const SCRATCH = new THREE.PerspectiveCamera(FOV, 1, 0.1, 500)
const POINT = new THREE.Vector3()

/** Corners that must be in frame: the playfield's four, and the display. */
function corners(withBackbox: boolean): THREE.Vector3[] {
  const top = ARCH.y + ARCH.r + 0.6
  const points = [
    at(FIELD.left - 0.5, -2.2, 0.8),
    at(LANE.outer + 0.5, -2.2, 0.8),
    at(FIELD.left - 0.5, top, 0.8),
    at(LANE.outer + 0.5, top, 0.8),
  ]
  if (withBackbox) points.push(at(FIELD.left, top + 0.6, 4), at(LANE.outer, top + 0.6, 4))
  return points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
}

type Framing = { elevation: number; distance: number }

function solve(aspect: number): Framing {
  const tall = aspect < 0.85
  const elevation = THREE.MathUtils.degToRad(tall ? 66 : 52)
  const points = corners(!tall)
  const [cx, , cz] = at(TABLE_CENTRE.x, TABLE_CENTRE.y)
  const target = new THREE.Vector3(cx, 0, cz)
  SCRATCH.aspect = aspect
  SCRATCH.updateProjectionMatrix()
  const fits = (distance: number) => {
    SCRATCH.position.set(cx, Math.sin(elevation) * distance, cz + Math.cos(elevation) * distance)
    SCRATCH.lookAt(target)
    SCRATCH.updateMatrixWorld()
    return points.every((point) => {
      POINT.copy(point).project(SCRATCH)
      return Math.abs(POINT.x) < 0.94 && Math.abs(POINT.y) < 0.92 && POINT.z < 1
    })
  }
  let near = 5
  let far = 120
  for (let step = 0; step < 24; step += 1) {
    const middle = (near + far) / 2
    if (fits(middle)) far = middle
    else near = middle
  }
  return { elevation, distance: far }
}

type Eased = { eye: THREE.Vector3; look: THREE.Vector3; primed: boolean }

/** Ease the eye and the look point toward where they should be. Module level: see ./glow. */
function ease(eased: Eased, eyeX: number, eyeY: number, eyeZ: number, lookX: number, lookZ: number, delta: number) {
  const follow = eased.primed ? 1 - Math.exp(-delta * 4) : 1
  eased.eye.lerp(POINT.set(eyeX, eyeY, eyeZ), follow)
  eased.look.lerp(POINT.set(lookX, 0, lookZ), follow)
  eased.primed = true
}

export function CameraRig({ session, cover }: { session: Session; cover: boolean }) {
  const size = useThree((state) => state.size)
  const framing = useMemo(() => solve(size.width / Math.max(1, size.height)), [size])
  const [eased] = useState<Eased>(() => ({ eye: new THREE.Vector3(), look: new THREE.Vector3(), primed: false }))

  useFrame(({ camera, clock }, delta) => {
    const [cx, , cz] = at(TABLE_CENTRE.x, TABLE_CENTRE.y)
    const ball = session.world.ball
    const lean = cover ? 0 : 0.12
    const lookX = cx + (ball.x - cx) * lean
    const lookZ = cz + (-ball.y - cz) * lean

    let eyeX = cx
    let eyeY = Math.sin(framing.elevation) * framing.distance
    let eyeZ = cz + Math.cos(framing.elevation) * framing.distance
    if (cover) {
      // A slow drift round the front of the machine.
      const swing = Math.sin(clock.elapsedTime * 0.18) * 0.45
      const reach = Math.cos(framing.elevation) * framing.distance * 0.92
      eyeX = cx + Math.sin(swing) * reach
      eyeZ = cz + Math.cos(swing) * reach
      eyeY *= 0.9
    }

    const kick = Math.max(glow(session, 'bumper0', 0.2), glow(session, 'bumper1', 0.2), glow(session, 'bumper2', 0.2))
    const shake = cover ? 0 : kick * 0.09
    const t = clock.elapsedTime * 60

    ease(eased, eyeX, eyeY, eyeZ, lookX, lookZ, delta)

    camera.position.set(eased.eye.x + Math.sin(t) * shake, eased.eye.y + Math.cos(t * 1.3) * shake, eased.eye.z)
    camera.lookAt(eased.look)
  })
  return null
}

export { FOV }
