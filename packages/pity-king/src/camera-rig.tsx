'use client'

import { type RootState, useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import type { Session } from './session'
import { HALF, towerHeight } from './tower'

/**
 * One camera, two ways of looking: flat like an arcade cabinet, or deep.
 *
 * 2D is a long lens straight on from far away - near enough orthographic that
 * the girders read as lines on a screen. 3D is a wide lens close in, swung off
 * to one side and up a little, so the tower has depth and the king has a back.
 * Switching between them blends the field of view while keeping the framing,
 * so the camera dollies as the lens zooms: the tower stays the same size and
 * the world behind it stretches out or flattens. That *is* the toggle - no cut.
 *
 * The framing is the tower's width, always, and as much height as the screen
 * then allows; when that is less than the whole tower the camera follows the
 * climber up. On a phone held upright it usually fits the whole thing.
 *
 * Behind the cover the camera turns slowly round the tower in 3D.
 */

export type Look = '2d' | '3d'

const FOV_FLAT = 9
const FOV_DEEP = 44
/** The least height to show while following, so a wide screen does not crop the girder above. */
const LEAST_VIEW = 12.5

type Memory = { blend: number; centre: number | null; target: THREE.Vector3 }

/** One frame of the camera: ease the lens toward the look, the framing toward the climber. */
function frame({ camera, size, clock }: RootState, delta: number, session: Session, look: Look, cover: boolean, memory: Memory): void {
  const perspective = camera as THREE.PerspectiveCamera
  const dt = Math.min(delta, 0.1)
  const want = cover || look === '3d' ? 1 : 0
  memory.blend += (want - memory.blend) * Math.min(1, dt * 2.4)
  const m = memory.blend * memory.blend * (3 - 2 * memory.blend)

  const tall = towerHeight(session.tower)
  const aspect = size.width / Math.max(1, size.height)
  const across = (HALF + 1.2) * 2
  // Behind the cover, the whole tower: it is the picture on the box.
  const least = cover ? towerHeight(session.tower) + 3 : LEAST_VIEW
  const view = Math.max(least, across / aspect) * (1 + 0.12 * m)
  const { runner } = session
  const wantY =
    view >= tall + 1
      ? tall / 2 - 0.4
      : Math.min(Math.max(runner.y + 1.6, view / 2 - 1.8), tall - view / 2 + 0.8)
  memory.centre ??= wantY
  memory.centre += (wantY - memory.centre) * Math.min(1, dt * 3)
  const cy = memory.centre

  const fov = FOV_FLAT + (FOV_DEEP - FOV_FLAT) * m
  const distance = view / 2 / Math.tan(THREE.MathUtils.degToRad(fov / 2))
  const t = clock.elapsedTime
  const yaw = cover
    ? Math.sin(t * 0.11) * 0.55 - 0.15
    : m * (-0.3 + runner.x * 0.012 + Math.sin(t * 0.13) * 0.04)
  const lift = m * (cover ? 3.5 : 2.2)

  perspective.fov = fov
  perspective.near = Math.max(0.1, distance * 0.3)
  perspective.far = distance + 1800
  perspective.position.set(Math.sin(yaw) * distance, cy + lift, Math.cos(yaw) * distance)
  memory.target.set(runner.x * 0.12 * m, cy + lift * 0.25, 0)
  perspective.lookAt(memory.target)
  perspective.updateProjectionMatrix()
}

export function CameraRig({ session, look, cover }: { session: Session; look: Look; cover: boolean }) {
  const memory = useRef<Memory>({ blend: look === '3d' ? 1 : 0, centre: null, target: new THREE.Vector3() })
  useFrame((state, delta) => frame(state, delta, session, look, cover, memory.current))
  return null
}
