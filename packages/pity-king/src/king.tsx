'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { color, hologram, HOLO } from './palette'
import type { Session } from './session'

/**
 * The king: a big blocky hologram on the top girder, throwing rings.
 *
 * His crown is only an outline - the real one is on the ledge above him, which
 * is the whole reason you are climbing - and his face is two eyes and two
 * brows. The brows are the pity meter you can see from the bottom of the
 * tower: level and stern at first, tilting into a worried little roof with
 * every fall, until by the fourth he looks like he is about to apologise.
 *
 * His throwing arm swings on `sinceThrow`, so the windup is a tell you can
 * learn. Now and then the projection glitches sideways for a frame.
 */

export function King({ session }: { session: Session }) {
  const root = useRef<THREE.Group>(null)
  const throwing = useRef<THREE.Group>(null)
  const resting = useRef<THREE.Group>(null)
  const browL = useRef<THREE.Mesh>(null)
  const browR = useRef<THREE.Mesh>(null)
  const materials = useMemo(
    () => ({
      skin: hologram(HOLO.violet, HOLO.pink, 0.9),
      eye: new THREE.MeshBasicMaterial({ color: color(HOLO.gold, 2.2) }),
      brow: new THREE.MeshBasicMaterial({ color: color(HOLO.ice, 1.6) }),
      crown: new THREE.MeshBasicMaterial({ color: color(HOLO.pink, 2), wireframe: true }),
    }),
    [],
  )
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])

  useFrame(({ clock }) => {
    const group = root.current
    if (!group) return
    const t = clock.elapsedTime
    const { king } = session.tower
    const glitch = Math.sin(t * 0.7) > 0.985 ? Math.sin(t * 90) * 0.25 : 0
    group.position.set(king.x + glitch, king.y + Math.sin(t * 1.3) * 0.05, -0.1)
    group.rotation.y = 0.35 + Math.sin(t * 0.5) * 0.08

    // Windup behind the head, then over and down as the ring leaves.
    const since = session.sinceThrow
    const windup = session.throwIn < 0.45 ? 1 - session.throwIn / 0.45 : 0
    const swing = since < 0.4 ? since / 0.4 : 1
    const arm = since < 0.4 ? -2.6 + swing * 3.4 : -windup * 2.6
    throwing.current?.rotation.set(0, 0, arm)
    resting.current?.rotation.set(0, 0, -0.25 + Math.sin(t * 2) * 0.08)

    // Sorrier with every fall.
    const sorry = Math.min(session.falls, 4) / 4
    browL.current?.rotation.set(0, 0, -0.1 - sorry * 0.55)
    browR.current?.rotation.set(0, 0, 0.1 + sorry * 0.55)
    if (browL.current) browL.current.position.y = 2.38 + sorry * 0.08
    if (browR.current) browR.current.position.y = 2.38 + sorry * 0.08
  })

  const { skin, eye, brow, crown } = materials
  return (
    <group ref={root}>
      {/* Legs, body, head. */}
      <mesh position={[-0.35, 0.35, 0]} material={skin}>
        <boxGeometry args={[0.45, 0.7, 0.5]} />
      </mesh>
      <mesh position={[0.35, 0.35, 0]} material={skin}>
        <boxGeometry args={[0.45, 0.7, 0.5]} />
      </mesh>
      <mesh position={[0, 1.2, 0]} material={skin}>
        <boxGeometry args={[1.7, 1.1, 0.9]} />
      </mesh>
      <mesh position={[0, 2.2, 0]} material={skin}>
        <boxGeometry args={[1.1, 0.9, 0.85]} />
      </mesh>

      {/* The face. */}
      <mesh position={[-0.24, 2.18, 0.43]} material={eye}>
        <boxGeometry args={[0.16, 0.2, 0.02]} />
      </mesh>
      <mesh position={[0.24, 2.18, 0.43]} material={eye}>
        <boxGeometry args={[0.16, 0.2, 0.02]} />
      </mesh>
      <mesh ref={browL} position={[-0.24, 2.38, 0.44]} material={brow}>
        <boxGeometry args={[0.3, 0.06, 0.02]} />
      </mesh>
      <mesh ref={browR} position={[0.24, 2.38, 0.44]} material={brow}>
        <boxGeometry args={[0.3, 0.06, 0.02]} />
      </mesh>
      <mesh position={[0, 1.95, 0.43]} material={brow}>
        <boxGeometry args={[0.36, 0.05, 0.02]} />
      </mesh>

      {/* The outline of a crown he no longer has. */}
      <mesh position={[0, 2.85, 0]} material={crown}>
        <cylinderGeometry args={[0.5, 0.45, 0.35, 5, 1, true]} />
      </mesh>
      {Array.from({ length: 5 }, (_, index) => {
        const angle = (index / 5) * Math.PI * 2
        return (
          <mesh
            key={index}
            position={[Math.cos(angle) * 0.47, 3.17, Math.sin(angle) * 0.47]}
            material={crown}
          >
            <coneGeometry args={[0.1, 0.3, 4]} />
          </mesh>
        )
      })}

      {/* Arms: the right one throws, toward the girder he rolls down. */}
      <group ref={throwing} position={[0.95, 1.6, 0]}>
        <mesh position={[0.15, -0.5, 0]} material={skin}>
          <boxGeometry args={[0.36, 1.05, 0.4]} />
        </mesh>
      </group>
      <group ref={resting} position={[-0.95, 1.6, 0]}>
        <mesh position={[-0.15, -0.5, 0]} material={skin}>
          <boxGeometry args={[0.36, 1.05, 0.4]} />
        </mesh>
      </group>
    </group>
  )
}
