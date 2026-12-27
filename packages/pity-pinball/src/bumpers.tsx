'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { glow, setUniform } from './glow'
import { holoMaterial } from './holo'
import { color, HYPER } from './palette'
import type { Session } from './session'
import { at } from './space'
import { BUMPERS } from './table'

/**
 * The pop bumpers: three hologram drums with a ring of light and a chrome cap.
 *
 * A hit is three things at once, all read off the session's flash clock
 * (./glow): the drum goes white-hot, the cap jumps, and a shockwave ring
 * runs out across the glass. Each bumper wears its own hue from the
 * hyperwave list so the triangle reads as three things, not one.
 */

const HUES = [0.85, 0.52, 0.12]
const RINGS = [HYPER.magenta, HYPER.cyan, HYPER.sun]

function Bumper({ index, session }: { index: number; session: Session }) {
  const bumper = BUMPERS[index]
  const cap = useRef<THREE.Mesh>(null)
  const wave = useRef<THREE.Mesh>(null)
  const ring = useRef<THREE.MeshBasicMaterial>(null)
  const drum = useMemo(() => holoMaterial({ hue: HUES[index], spread: 0.35, side: THREE.DoubleSide }), [index])
  const bright = useMemo(() => color(RINGS[index]).multiplyScalar(2.2), [index])
  useEffect(() => () => drum.dispose(), [drum])

  useFrame(() => {
    const hit = glow(session, `bumper${index}`, 0.3)
    setUniform(drum.uniforms.uFlash, hit)
    cap.current?.position.setY(0.5 + hit * 0.12)
    ring.current?.color.copy(bright).multiplyScalar(1 + hit * 1.5)
    const out = glow(session, `bumper${index}`, 0.45)
    if (wave.current) {
      wave.current.visible = out > 0
      const grow = 1 + (1 - out) * 1.6
      wave.current.scale.set(grow, grow, 1)
      ;(wave.current.material as THREE.MeshBasicMaterial).opacity = out
    }
  })

  return (
    <group position={at(bumper.x, bumper.y)}>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[bumper.r + 0.08, bumper.r + 0.12, 0.1, 40]} />
        <meshStandardMaterial color={HYPER.deep} metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.28, 0]} material={drum} renderOrder={2}>
        <cylinderGeometry args={[bumper.r, bumper.r, 0.42, 40, 1, true]} />
      </mesh>
      <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[bumper.r + 0.01, 0.035, 8, 48]} />
        <meshBasicMaterial ref={ring} color={bright} toneMapped={false} />
      </mesh>
      <mesh ref={cap} position={[0, 0.5, 0]}>
        <cylinderGeometry args={[bumper.r + 0.06, bumper.r - 0.02, 0.09, 40]} />
        <meshStandardMaterial
          color={HYPER.chrome}
          metalness={1}
          roughness={0.22}
          emissive={RINGS[index]}
          emissiveIntensity={0.35}
        />
      </mesh>
      <mesh ref={wave} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[bumper.r + 0.1, bumper.r + 0.22, 48]} />
        <meshBasicMaterial
          color={bright}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

export function Bumpers({ session }: { session: Session }) {
  return (
    <>
      {BUMPERS.map((_, index) => (
        <Bumper key={index} index={index} session={session} />
      ))}
    </>
  )
}
