'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { color, HOLO } from './palette'
import { drainBursts, type Burst, type Session } from './session'

/**
 * Bursts of light: a climber coming apart, a ring breaking on the prism, the
 * prism taken, the crown won.
 *
 * One pool of points, reused round-robin. ./session queues bursts; this drains
 * them each frame, so a burst is never drawn twice and never queued by React.
 */

const POOL = 480

const KINDS: Record<Burst['kind'], { count: number; speed: number; colours: string[] }> = {
  fall: { count: 90, speed: 5, colours: [HOLO.cyan, HOLO.ice, HOLO.pink] },
  smash: { count: 40, speed: 4, colours: [HOLO.orange, HOLO.gold, HOLO.pink] },
  prism: { count: 60, speed: 3.5, colours: [HOLO.pink, HOLO.cyan, HOLO.mint, HOLO.gold, HOLO.violet] },
  crown: { count: 140, speed: 6, colours: [HOLO.gold, HOLO.gold, HOLO.pink, HOLO.ice] },
}

type Pool = {
  geometry: THREE.BufferGeometry
  positions: Float32Array
  colours: Float32Array
  velocity: Float32Array
  life: Float32Array
  base: Float32Array
  next: number
}

/** One frame of the pool: start what was queued, move and fade what is alive. */
function step(state: Pool, session: Session, delta: number): void {
  const dt = Math.min(delta, 0.05)
  for (const burst of drainBursts(session)) {
    const kind = KINDS[burst.kind]
    for (let n = 0; n < kind.count; n += 1) {
      const index = state.next
      state.next = (state.next + 1) % POOL
      const angle = Math.random() * Math.PI * 2
      const lift = Math.random() * 2 - 1
      const speed = kind.speed * (0.3 + Math.random() * 0.7)
      state.positions.set([burst.x, burst.y, 0.2], index * 3)
      state.velocity.set(
        [Math.cos(angle) * speed, lift * speed + 1.5, Math.sin(angle) * speed * 0.5],
        index * 3,
      )
      const tint = color(kind.colours[n % kind.colours.length], 2)
      state.base.set([tint.r, tint.g, tint.b], index * 3)
      state.life[index] = 0.7 + Math.random() * 0.7
    }
  }

  for (let index = 0; index < POOL; index += 1) {
    if (state.life[index] <= 0) continue
    state.life[index] -= dt
    const i3 = index * 3
    state.velocity[i3 + 1] -= 6 * dt
    state.positions[i3] += state.velocity[i3] * dt
    state.positions[i3 + 1] += state.velocity[i3 + 1] * dt
    state.positions[i3 + 2] += state.velocity[i3 + 2] * dt
    const fade = Math.max(0, Math.min(1, state.life[index]))
    state.colours[i3] = state.base[i3] * fade
    state.colours[i3 + 1] = state.base[i3 + 1] * fade
    state.colours[i3 + 2] = state.base[i3 + 2] * fade
    if (state.life[index] <= 0) state.positions[i3 + 1] = -999
  }
  state.geometry.attributes.position.needsUpdate = true
  state.geometry.attributes.color.needsUpdate = true
}

export function Sparks({ session }: { session: Session }) {
  const state = useMemo(() => {
    const geometry = new THREE.BufferGeometry()
    const positions = new Float32Array(POOL * 3).fill(-999)
    const colours = new Float32Array(POOL * 3)
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3))
    const material = new THREE.PointsMaterial({
      size: 0.13,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return {
      geometry,
      material,
      positions,
      colours,
      velocity: new Float32Array(POOL * 3),
      life: new Float32Array(POOL),
      base: new Float32Array(POOL * 3),
      next: 0,
    }
  }, [])
  useEffect(
    () => () => {
      state.geometry.dispose()
      state.material.dispose()
    },
    [state],
  )

  useFrame((_, delta) => step(state, session, delta))

  return <points geometry={state.geometry} material={state.material} frustumCulled={false} />
}
