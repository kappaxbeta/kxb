'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { holoMaterial } from './holo-material'
import { BALL_RADIUS } from './lane'
import type { Ball as BallState } from './physics'
import { STAND, type Session } from './session'

/**
 * The ball, the line you are about to throw it along, and - in a headset - the
 * stand it waits on.
 *
 * The ball is a swirl of rainbow under a clear coat with an iridescent film on
 * top, so it changes colour as it turns toward the light. It has to have a
 * pattern at all for a reason: a plain sphere rolling looks exactly like one
 * sliding, and a ball that visibly rolls is half of what makes the hook read.
 * So the swirl is painted on, finger holes and all, and the ball is turned by
 * the distance it travels.
 */

function paintBall(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const context = canvas.getContext('2d')!
  const gradient = context.createLinearGradient(0, 0, 512, 0)
  for (let stop = 0; stop <= 6; stop += 1) {
    gradient.addColorStop(stop / 6, `hsl(${stop * 60}, 95%, 55%)`)
  }
  context.fillStyle = gradient
  context.fillRect(0, 0, 512, 256)

  // Swirls: dark bands wandering across the rainbow, the marbling of a urethane ball.
  context.globalCompositeOperation = 'multiply'
  for (let band = 0; band < 7; band += 1) {
    context.beginPath()
    for (let x = 0; x <= 512; x += 8) {
      const y = 128 + Math.sin(x / 40 + band * 1.7) * 60 + Math.sin(x / 13 + band) * 14 + (band - 3) * 26
      if (x === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.lineWidth = 6 + (band % 3) * 5
    context.strokeStyle = `hsla(${260 + band * 12}, 70%, 22%, 0.75)`
    context.stroke()
  }
  context.globalCompositeOperation = 'source-over'

  // Three finger holes.
  for (const [x, y, r] of [
    [256, 70, 13],
    [236, 104, 11],
    [276, 104, 11],
  ] as const) {
    context.beginPath()
    context.ellipse(x, y, r, r * 0.9, 0, 0, Math.PI * 2)
    context.fillStyle = '#05010c'
    context.fill()
    context.lineWidth = 2
    context.strokeStyle = 'rgba(255,255,255,0.5)'
    context.stroke()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

const AXIS = new THREE.Vector3()
const TURN = new THREE.Quaternion()

/** Move the ball mesh to the simulated ball and roll it by how far it went. */
function roll(mesh: THREE.Object3D, ball: BallState, delta: number): void {
  mesh.position.set(ball.x, ball.y, ball.z)
  const speed = Math.hypot(ball.vx, ball.vz)
  if (speed < 1e-3 || !ball.live) return
  // Rolling along v turns the ball about up × v.
  AXIS.set(ball.vz, 0, -ball.vx).normalize()
  TURN.setFromAxisAngle(AXIS, (speed * delta) / BALL_RADIUS)
  mesh.quaternion.premultiply(TURN)
}

/** The aiming line: on the foul line, before the throw, on a screen only. */
function guide(mesh: THREE.Object3D, session: Session): void {
  const show = session.game.phase === 'ready' && !session.vr
  mesh.visible = show
  if (show) mesh.position.x = session.aimX
}

export function Ball({ session }: { session: Session }) {
  const texture = useMemo(() => paintBall(), [])
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: texture,
        roughness: 0.12,
        metalness: 0.15,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        iridescence: 0.9,
        iridescenceIOR: 1.7,
        emissive: new THREE.Color('#ffffff'),
        emissiveMap: texture,
        emissiveIntensity: 0.18,
      }),
    [texture],
  )
  const line = useMemo(() => holoMaterial({ hue: 0.5, opacity: 1.2, scan: 0.9 }), [])
  const stand = useMemo(() => holoMaterial({ hue: 0.75, opacity: 1 }), [])
  useEffect(
    () => () => {
      texture.dispose()
      material.dispose()
      line.dispose()
      stand.dispose()
    },
    [texture, material, line, stand],
  )

  const ball = useRef<THREE.Mesh>(null)
  const aim = useRef<THREE.Mesh>(null)
  const pedestal = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    if (ball.current) roll(ball.current, session.world.ball, delta)
    if (aim.current) guide(aim.current, session)
    if (pedestal.current) pedestal.current.visible = session.vr
  })

  return (
    <group>
      <mesh ref={ball} material={material}>
        <sphereGeometry args={[BALL_RADIUS, 48, 32]} />
      </mesh>

      {/* A ribbon of light from the ball toward the arrows. */}
      <mesh ref={aim} rotation-x={-Math.PI / 2} position={[0, 0.004, -2.4]} material={line}>
        <planeGeometry args={[0.025, 5.2]} />
      </mesh>

      <group ref={pedestal} position={[STAND.x, 0, STAND.z]} visible={false}>
        <mesh position={[0, (STAND.y - BALL_RADIUS) / 2, 0]} material={stand}>
          <cylinderGeometry args={[0.09, 0.16, STAND.y - BALL_RADIUS - 0.02, 24, 1, true]} />
        </mesh>
        <mesh position={[0, STAND.y - BALL_RADIUS - 0.01, 0]} rotation-x={-Math.PI / 2} material={stand}>
          <ringGeometry args={[0.08, 0.13, 32]} />
        </mesh>
      </group>
    </group>
  )
}
