'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { glow, setUniform } from './glow'
import { holoMaterial } from './holo'
import { color, HYPER } from './palette'
import type { Session } from './session'
import { SLINGS, type Sling } from './table'

/**
 * The slingshots: hologram wedges above the flippers, with a rubber band of
 * light along the kicking face that snaps white and bulges when it fires.
 */

const HEIGHT = 0.45

function wedge(sling: Sling): THREE.ExtrudeGeometry {
  // Drawn in table (x, y); laid flat by the mesh's rotation, so shape y becomes world -z.
  const shape = new THREE.Shape(sling.corners.map((corner) => new THREE.Vector2(corner.x, corner.y)))
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: HEIGHT, bevelEnabled: false })
  return geometry
}

function SlingShot({ index, session }: { index: number; session: Session }) {
  const sling = SLINGS[index]
  const band = useRef<THREE.Mesh>(null)
  const bandColour = useRef<THREE.MeshBasicMaterial>(null)
  const { geometry, material, face, bright } = useMemo(() => {
    const [top, , foot] = sling.corners
    return {
      geometry: wedge(sling),
      material: holoMaterial({ hue: sling.side === 'left' ? 0.83 : 0.5, spread: 0.4, side: THREE.DoubleSide }),
      face: {
        x: (top.x + foot.x) / 2,
        y: (top.y + foot.y) / 2,
        length: Math.hypot(top.x - foot.x, top.y - foot.y),
        angle: Math.atan2(top.y - foot.y, top.x - foot.x),
        // Outward: away from the wedge's middle, so the bulge goes toward the ball.
        out: sling.side === 'left' ? 1 : -1,
      },
      bright: color(HYPER.mint).multiplyScalar(2),
    }
  }, [sling])
  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  useFrame(() => {
    const hit = glow(session, `sling${index}`, 0.22)
    setUniform(material.uniforms.uFlash, hit * 0.8)
    band.current?.scale.set(1, 1 + hit * 2.5, 1)
    bandColour.current?.color.copy(bright).multiplyScalar(1 + hit * 2)
  })

  return (
    <group>
      <mesh geometry={geometry} material={material} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} />
      <group position={[face.x, HEIGHT * 0.5, -face.y]} rotation={[0, face.angle, 0]}>
        <mesh ref={band} position={[0, 0, (face.out * 0.07) / 1]}>
          <boxGeometry args={[face.length * 0.9, HEIGHT * 0.6, 0.06]} />
          <meshBasicMaterial ref={bandColour} color={bright} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

export function Slings({ session }: { session: Session }) {
  return (
    <>
      {SLINGS.map((_, index) => (
        <SlingShot key={index} index={index} session={session} />
      ))}
    </>
  )
}
