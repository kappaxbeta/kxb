'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { color, HOLO } from './palette'
import type { Session } from './session'

/**
 * The two things worth reaching: the crown on its ledge, and the prism.
 *
 * The crown is the only solid gold in a world of projections - a band and
 * five points, turning slowly in a column of light so it can be found from
 * the bottom of the tower. When the king gives up it leaves the ledge and
 * drifts down to you (`session.crownAt`), column and all.
 *
 * The prism floats over a girder halfway up, cycling through the rainbow
 * until it is picked up.
 */

function Crown({ session }: { session: Session }) {
  const group = useRef<THREE.Group>(null)
  const gold = useMemo(() => new THREE.MeshBasicMaterial({ color: color(HOLO.gold, 1.9) }), [])
  const gem = useMemo(() => new THREE.MeshBasicMaterial({ color: color(HOLO.pink, 2.6) }), [])
  const beam = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: color(HOLO.gold, 0.8),
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  )
  useEffect(
    () => () => {
      gold.dispose()
      gem.dispose()
      beam.dispose()
    },
    [gold, gem, beam],
  )

  useFrame(({ clock }) => {
    const target = group.current
    if (!target) return
    const t = clock.elapsedTime
    target.position.set(session.crownAt.x, session.crownAt.y + 0.55 + Math.sin(t * 2) * 0.08, 0.1)
    target.rotation.y = t * 0.9
    // Cleared: the crown sits on the climber's head and stops bobbing about.
    if (session.phase === 'clear' || session.phase === 'done') {
      const { runner } = session
      target.position.set(runner.x, runner.y + 1.28, 0.15)
      target.scale.setScalar(0.7)
    } else {
      target.scale.setScalar(1)
    }
  })

  return (
    <group ref={group}>
      <mesh material={gold}>
        <cylinderGeometry args={[0.34, 0.3, 0.22, 10, 1, true]} />
      </mesh>
      {Array.from({ length: 5 }, (_, index) => {
        const angle = (index / 5) * Math.PI * 2
        return (
          <group key={index} position={[Math.cos(angle) * 0.32, 0.22, Math.sin(angle) * 0.32]}>
            <mesh material={gold}>
              <coneGeometry args={[0.08, 0.24, 4]} />
            </mesh>
            <mesh position={[0, -0.18, 0]} material={gem}>
              <octahedronGeometry args={[0.05, 0]} />
            </mesh>
          </group>
        )
      })}
      <mesh position={[0, 3.5, 0]} material={beam}>
        <cylinderGeometry args={[0.45, 0.6, 7, 16, 1, true]} />
      </mesh>
    </group>
  )
}

function Prism({ session }: { session: Session }) {
  const mesh = useRef<THREE.Mesh>(null)
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: color(HOLO.cyan, 2) }), [])
  useEffect(() => () => material.dispose(), [material])
  useFrame(({ clock }) => {
    const target = mesh.current
    if (!target) return
    const t = clock.elapsedTime
    target.visible = session.prismWaiting && session.phase !== 'done'
    target.position.set(session.tower.prism.x, session.tower.prism.y + Math.sin(t * 2.4) * 0.1, 0.15)
    target.rotation.set(t * 0.8, t * 1.3, 0)
    material.color.setHSL((t * 0.25) % 1, 1, 0.6).multiplyScalar(2.2)
  })
  return (
    <mesh ref={mesh} material={material}>
      <octahedronGeometry args={[0.26, 0]} />
    </mesh>
  )
}

export function Treasures({ session }: { session: Session }) {
  return (
    <group>
      <Crown session={session} />
      <Prism session={session} />
    </group>
  )
}
