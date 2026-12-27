'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { color, HYPER } from './palette'
import type { Session } from './session'
import { at } from './space'
import { FLIPPERS, type FlipperSpec } from './table'

/**
 * The flippers: chrome-pink bats with a cyan rubber of light round them.
 *
 * The shape is the physics' tapered capsule exactly - a circle at the pivot,
 * a smaller one at the tip, joined by their tangents - so what you see hit
 * the ball is what hit the ball. Built once in a local frame pointing along
 * +x and turned to the session's angle every frame; the mirror for the right
 * flipper is a 180° turn of the local angle, the same as ./flipper does it.
 */

function outline(spec: FlipperSpec, grow: number): THREE.Shape {
  const length = spec.length
  const r0 = spec.r0 + grow
  const r1 = spec.r1 + grow
  // The outer tangents of two circles on the x axis touch both at the same angle,
  // leaning off vertical toward the small end by asin((r0 - r1) / length).
  const tilt = Math.asin((r0 - r1) / length)
  const top = Math.PI / 2 - tilt
  const shape = new THREE.Shape()
  shape.absarc(0, 0, r0, top, 2 * Math.PI - top, false)
  shape.absarc(length, 0, r1, -top, top, false)
  shape.closePath()
  return shape
}

function Bat({ index, session }: { index: number; session: Session }) {
  const spec = FLIPPERS[index]
  const turn = useRef<THREE.Group>(null)
  const rubber = useRef<THREE.MeshBasicMaterial>(null)
  const { body, band, bright } = useMemo(() => {
    const bevel = { bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }
    return {
      body: new THREE.ExtrudeGeometry(outline(spec, 0), { depth: 0.34, ...bevel }),
      band: new THREE.ExtrudeGeometry(outline(spec, 0.045), { depth: 0.09, bevelEnabled: false }),
      bright: color(HYPER.cyan).multiplyScalar(2.2),
    }
  }, [spec])
  useEffect(
    () => () => {
      body.dispose()
      band.dispose()
    },
    [body, band],
  )

  useFrame(() => {
    const flipper = session.world.flippers[index]
    const group = turn.current
    if (!group) return
    const local = spec.side === 'left' ? flipper.angle : Math.PI - flipper.angle
    group.rotation.y = local
    group.scale.set(flipper.scale, 1, flipper.scale)
    rubber.current?.color.copy(bright).multiplyScalar(flipper.held ? 1.8 : 1)
  })

  return (
    <group position={at(spec.pivot.x, spec.pivot.y)}>
      <group ref={turn}>
        <group rotation={[-Math.PI / 2, 0, 0]}>
          <mesh geometry={body} position={[0, 0, 0.04]}>
            <meshStandardMaterial
              color={HYPER.magenta}
              metalness={0.85}
              roughness={0.18}
              emissive={HYPER.magenta}
              emissiveIntensity={0.45}
            />
          </mesh>
          <mesh geometry={band} position={[0, 0, 0.17]}>
            <meshBasicMaterial ref={rubber} color={bright} toneMapped={false} />
          </mesh>
        </group>
        <mesh position={[0, 0.44, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.06, 20]} />
          <meshStandardMaterial color={HYPER.chrome} metalness={1} roughness={0.2} />
        </mesh>
      </group>
    </group>
  )
}

export function Flippers({ session }: { session: Session }) {
  return (
    <>
      {FLIPPERS.map((_, index) => (
        <Bat key={index} index={index} session={session} />
      ))}
    </>
  )
}
