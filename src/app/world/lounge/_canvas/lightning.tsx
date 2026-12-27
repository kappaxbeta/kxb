'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import type * as THREE from 'three'
import { BOLT_LIFE, flicker, GLOW, makeBolt } from '@/app/world/lounge/_canvas/bolt-light'
import { type Clock, ended, tick } from '@/app/world/lounge/_canvas/flare-clock'
import type { Flare } from '@/app/world/_stores/flare-store'

/**
 * A bolt from one body to another.
 *
 * Several forks are cut once and shown one after the other, which is what makes
 * it jump. A drawing like every flare: who it hurt went out as a hit.
 */

export function Lightning({ flare, onDone }: { flare: Flare; onDone: () => void }) {
  const [made] = useState(() => makeBolt(flare))
  const [clock] = useState<Clock>(() => ({ t: 0, over: false }))
  const forks = useRef<THREE.Group>(null)
  const flash = useRef<THREE.PointLight>(null)

  useFrame((_, delta) => {
    const through = tick(clock, delta, BOLT_LIFE)
    flicker(forks.current?.children ?? [], flash.current, through)
    if (through >= 1 && ended(clock)) onDone()
  })

  useEffect(
    () => () => {
      for (const fork of made.forks) {
        fork.core.dispose()
        fork.glow.dispose()
      }
      made.core.dispose()
      made.glow.dispose()
    },
    [made],
  )

  return (
    <>
      <group ref={forks}>
        {made.forks.map((fork, index) => (
          <group key={index}>
            <mesh geometry={fork.core} material={made.core} />
            <mesh geometry={fork.glow} material={made.glow} />
          </group>
        ))}
      </group>
      <pointLight ref={flash} position={made.to} color={GLOW} distance={9} intensity={0} />
    </>
  )
}
