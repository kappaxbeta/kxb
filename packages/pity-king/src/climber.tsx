'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { color, hologram, HOLO } from './palette'
import type { Session } from './session'

/**
 * The climber, drawn: a little hologram of a person in a visor.
 *
 * Built from boxes, the way the tower is, and moved by hand from the runner's
 * state every frame - legs and arms swinging by the distance walked, tucked in
 * the air, alternating on a ladder with its back to you. It turns to face where
 * it is going, far enough that the visor shows in profile when the camera is
 * flat and the body shows its depth when it is not.
 *
 * With the prism it runs through the rainbow. While it is a cloud of sparks
 * (./sparks) it is not drawn at all.
 */

function Limb({
  at,
  size,
  pivot,
  skin,
}: {
  at: [number, number, number]
  size: [number, number, number]
  pivot: React.RefObject<THREE.Group | null>
  skin: THREE.Material
}) {
  return (
    <group ref={pivot} position={at}>
      <mesh position={[0, -size[1] / 2, 0]} material={skin}>
        <boxGeometry args={size} />
      </mesh>
    </group>
  )
}

export function Climber({ session }: { session: Session }) {
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const legL = useRef<THREE.Group>(null)
  const legR = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const skin = useMemo(() => hologram(HOLO.cyan, HOLO.ice, 0.95), [])
  const visor = useMemo(() => new THREE.MeshBasicMaterial({ color: color(HOLO.pink, 2.4) }), [])
  useEffect(
    () => () => {
      skin.dispose()
      visor.dispose()
    },
    [skin, visor],
  )

  useFrame(({ clock }) => {
    const group = root.current
    if (!group) return
    const { runner, phase, prism } = session
    group.visible = runner.state !== 'dead' && phase !== 'fallen'
    group.position.set(runner.x, runner.y, 0.15)

    const climbing = runner.state === 'climb'
    const turn = climbing ? Math.PI : runner.facing * 1.25
    group.rotation.y += (turn - group.rotation.y) * 0.3

    const stride = runner.stride * 3.4
    let legs = 0
    let arms = 0
    let tuck = 0
    if (runner.state === 'ground' && Math.abs(runner.vx) > 0) {
      legs = Math.sin(stride) * 0.7
      arms = -legs * 0.8
    } else if (runner.state === 'air') {
      tuck = 0.6
    } else if (climbing) {
      legs = Math.sin(stride) * 0.5
      arms = Math.sin(stride + Math.PI / 2) * 0.6
    }
    legL.current?.rotation.set(legs - tuck, 0, 0)
    legR.current?.rotation.set(-legs - tuck * 0.4, 0, 0)
    armL.current?.rotation.set(climbing ? Math.PI - 0.4 + arms : arms - tuck * 2, 0, 0)
    armR.current?.rotation.set(climbing ? Math.PI - 0.4 - arms : -arms - tuck * 2, 0, 0)
    if (body.current) body.current.position.y = runner.state === 'ground' ? Math.abs(Math.sin(stride)) * 0.04 : 0

    const fill = skin.uniforms.uColor.value as THREE.Color
    if (prism > 0) fill.setHSL((clock.elapsedTime * 0.9) % 1, 1, 0.6)
    else fill.set(HOLO.cyan)
  })

  return (
    <group ref={root}>
      <group ref={body}>
        <Limb at={[-0.1, 0.44, 0]} size={[0.13, 0.44, 0.15]} pivot={legL} skin={skin} />
        <Limb at={[0.1, 0.44, 0]} size={[0.13, 0.44, 0.15]} pivot={legR} skin={skin} />
        <Limb at={[-0.25, 0.8, 0]} size={[0.1, 0.38, 0.12]} pivot={armL} skin={skin} />
        <Limb at={[0.25, 0.8, 0]} size={[0.1, 0.38, 0.12]} pivot={armR} skin={skin} />
        <mesh position={[0, 0.62, 0]} material={skin}>
          <boxGeometry args={[0.38, 0.4, 0.24]} />
        </mesh>
        <mesh position={[0, 0.98, 0]} material={skin}>
          <boxGeometry args={[0.3, 0.28, 0.28]} />
        </mesh>
        <mesh position={[0, 1.0, 0.145]} material={visor}>
          <boxGeometry args={[0.24, 0.08, 0.02]} />
        </mesh>
      </group>
    </group>
  )
}

