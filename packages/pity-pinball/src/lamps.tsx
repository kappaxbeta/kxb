'use client'

import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { glow } from './glow'
import { color, HYPER } from './palette'
import type { Session } from './session'
import { at } from './space'
import { KICKBACKS, MERCY_POST, ROLLOVERS, SUN, TARGETS } from './table'

/**
 * Everything on the table that is mostly a light: the standup targets and
 * their inserts, the top lanes, the kickback arrows, the sun's saucer, and
 * the mercy post rising out of the apron.
 *
 * A lamp is one of three states - dark, lit, or just hit - and every one
 * here is a basic material whose colour is pushed past 1 to light it, so the
 * bloom does the glowing and nothing needs a real light source.
 */

const DIM = 0.12

/** Set a lamp's colour to `base` at `level` brightness (1 = lit). */
function shine(material: THREE.MeshBasicMaterial | null, base: THREE.Color, level: number): void {
  material?.color.copy(base).multiplyScalar(level)
}

function Targets({ session }: { session: Session }) {
  const faces = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const inserts = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const tones = useMemo(
    () => TARGETS.map((target) => color(target.side === 'left' ? HYPER.magenta : HYPER.cyan)),
    [],
  )

  useFrame(() => {
    for (const [index] of TARGETS.entries()) {
      const lit = session.letters[index]
      const hit = glow(session, `target${index}`, 0.3)
      shine(faces.current[index], tones[index], (lit ? 2 : 0.5) + hit * 3)
      const blink = session.sunLit ? 0.5 + 0.5 * Math.sin(session.time * 10) : 1
      shine(inserts.current[index], tones[index], lit ? 2.4 * blink : DIM)
    }
  })

  return (
    <>
      {TARGETS.map((target, index) => {
        const middle = { x: target.a.x, y: (target.a.y + target.b.y) / 2 }
        const inward = target.side === 'left' ? 1 : -1
        return (
          <group key={index}>
            <mesh position={at(middle.x, middle.y, 0.25)}>
              <boxGeometry args={[0.08, 0.4, 0.5]} />
              <meshBasicMaterial
                ref={(material) => {
                  faces.current[index] = material
                }}
                toneMapped={false}
              />
            </mesh>
            <mesh position={at(middle.x + inward * 0.75, middle.y, 0.012)} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.17, 20]} />
              <meshBasicMaterial
                ref={(material) => {
                  inserts.current[index] = material
                }}
                toneMapped={false}
              />
            </mesh>
          </group>
        )
      })}
    </>
  )
}

function Rollovers({ session }: { session: Session }) {
  const lamps = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const tone = useMemo(() => color(HYPER.sun), [])
  useFrame(() => {
    for (const [index] of ROLLOVERS.entries()) {
      const hit = glow(session, `rollover${index}`, 0.4)
      shine(lamps.current[index], tone, (session.lanes[index] ? 2.2 : DIM) + hit * 2)
    }
  })
  return (
    <>
      {ROLLOVERS.map((lane, index) => (
        <mesh key={index} position={at(lane.x, lane.y, 0.012)} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.18, 0.3, 3, 1, Math.PI / 2]} />
          <meshBasicMaterial
            ref={(material) => {
              lamps.current[index] = material
            }}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  )
}

function Kickbacks({ session }: { session: Session }) {
  const lamps = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const tone = useMemo(() => color(HYPER.mint), [])
  useFrame(() => {
    for (const [index] of KICKBACKS.entries()) {
      const armed = session.world.kickbacks[index]
      const pulse = 0.7 + 0.3 * Math.sin(session.time * 6)
      const hit = glow(session, `kickback${index}`, 0.5)
      shine(lamps.current[index], tone, (armed ? 2 * pulse : 0.08) + hit * 3)
    }
  })
  return (
    <>
      {KICKBACKS.map((kicker, index) => (
        <mesh key={index} position={at(kicker.x, kicker.y + 0.9, 0.012)} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.32, 3, Math.PI / 2]} />
          <meshBasicMaterial
            ref={(material) => {
              lamps.current[index] = material
            }}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  )
}

function Saucer({ session }: { session: Session }) {
  const ring = useRef<THREE.MeshBasicMaterial>(null)
  const tone = useMemo(() => color(HYPER.sun), [])
  useFrame(() => {
    const hit = glow(session, 'sun', 1.3)
    const lit = session.sunLit ? 1.6 + Math.sin(session.time * 8) * 0.8 : 0.6
    shine(ring.current, tone, lit + hit * 2.5)
  })
  return (
    <group position={at(SUN.x, SUN.y)}>
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[SUN.r + 0.05, 32]} />
        <meshBasicMaterial color={HYPER.ink} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[SUN.r + 0.06, SUN.r + 0.16, 40]} />
        <meshBasicMaterial ref={ring} toneMapped={false} />
      </mesh>
    </group>
  )
}

function MercyPost({ session }: { session: Session }) {
  const post = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    const group = post.current
    if (!group) return
    const target = session.world.mercy ? 0 : -0.7
    group.position.y += (target - group.position.y) * (1 - Math.exp(-delta * 3))
    group.visible = group.position.y > -0.68
  })
  return (
    <group position={at(MERCY_POST.x, MERCY_POST.y)}>
      <group ref={post} position={[0, -0.7, 0]}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[MERCY_POST.r, MERCY_POST.r, 0.6, 24]} />
          <meshStandardMaterial color={HYPER.chrome} metalness={1} roughness={0.15} emissive={HYPER.magenta} emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[MERCY_POST.r + 0.02, 0.04, 8, 32]} />
          <meshBasicMaterial color={color(HYPER.mint).multiplyScalar(2)} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

export function Lamps({ session }: { session: Session }) {
  return (
    <>
      <Targets session={session} />
      <Rollovers session={session} />
      <Kickbacks session={session} />
      <Saucer session={session} />
      <MercyPost session={session} />
    </>
  )
}
