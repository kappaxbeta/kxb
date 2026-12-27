'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { BALL_RADIUS, type Hole } from './hole'
import { COLOURWAYS, color } from './palette'
import type { Session } from './session'
import { height } from './terrain'

/**
 * What aiming looks like on the carpet.
 *
 * While you pull, a row of dots runs from the ball the way it will go,
 * longer and hotter the harder you pull - cyan for a tap, pink for a putt,
 * white for everything you have. It is straight on purpose: reading the hills
 * is the game, so the guide says where you are pointing, not where you will
 * end up.
 *
 * While it is your turn and you are not pulling, a ring breathes round the
 * ball: that is where to put your finger.
 */

const DOTS = 18
const SOFT = new THREE.Color()
const HARD = new THREE.Color()
const WHITE = new THREE.Color(1, 1, 1)
const DOT = new THREE.Color()
const PLACE = new THREE.Matrix4()

export function AimGuide({ hole, session, active }: { hole: Hole; session: Session; active: boolean }) {
  const dots = useRef<THREE.InstancedMesh>(null)
  const ring = useRef<THREE.Mesh>(null)
  const ringMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  )
  useEffect(() => () => ringMaterial.dispose(), [ringMaterial])

  useFrame((state) => {
    const colours = COLOURWAYS[hole.tint]
    const yourTurn = active && session.phase === 'aim'
    const { aim, ball } = session
    const ground = height(hole, ball.x, ball.z)

    const mesh = dots.current
    if (mesh) {
      mesh.visible = yourTurn && aim.active && aim.power > 0.02
      if (mesh.visible) {
        const length = Math.hypot(aim.dx, aim.dz) || 1
        const ux = aim.dx / length
        const uz = aim.dz / length
        const reach = 0.35 + aim.power * 3.4
        SOFT.set(colours.contour)
        HARD.set(colours.edge)
        DOT.copy(SOFT).lerp(HARD, Math.min(1, aim.power * 1.6))
        if (aim.power > 0.65) DOT.lerp(WHITE, (aim.power - 0.65) / 0.35)
        for (let k = 0; k < DOTS; k += 1) {
          const along = BALL_RADIUS * 2 + (k / (DOTS - 1)) * reach
          const x = ball.x + ux * along
          const z = ball.z + uz * along
          const size = 1 - (k / DOTS) * 0.6
          PLACE.makeScale(size, size, size).setPosition(x, height(hole, x, z) + 0.025, z)
          mesh.setMatrixAt(k, PLACE)
          mesh.setColorAt(k, SOFT.copy(DOT).multiplyScalar(2.6 * (1 - (k / DOTS) * 0.7)))
        }
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      }
    }

    const halo = ring.current
    if (halo) {
      halo.visible = yourTurn && !aim.active
      const beat = 0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 3)
      halo.position.set(ball.x, ground + 0.012, ball.z)
      halo.scale.setScalar(1 + beat * 0.25)
      ringMaterial.color.set(colours.contour).multiplyScalar(0.8 + beat * 1.2)
    }
  })

  return (
    <group>
      <instancedMesh ref={dots} args={[undefined, undefined, DOTS]} frustumCulled={false}>
        <sphereGeometry args={[0.022, 10, 8]} />
        <meshBasicMaterial color={color('#ffffff')} />
      </instancedMesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} material={ringMaterial} renderOrder={3}>
        <ringGeometry args={[BALL_RADIUS * 2.2, BALL_RADIUS * 2.7, 48]} />
      </mesh>
    </group>
  )
}
