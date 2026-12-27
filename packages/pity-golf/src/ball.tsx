'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { BALL_RADIUS, type Hole } from './hole'
import { COLOURWAYS, color } from './palette'
import type { Session } from './session'
import { height } from './terrain'

/**
 * The ball, and the light it leaves behind.
 *
 * The physics only knows a point on the carpet; this turns that into a ball
 * that sits on the hills, rolls (it is striped, so you can see it turn), drops
 * into the cup with a little slide to the middle, and tumbles away into the
 * void when it finds a pit. Behind it, a flat ribbon of the hole's edge
 * colour fades out over the last half second of travel.
 */

const TRAIL = 40

function stripes(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 32
  const context = canvas.getContext('2d')
  if (!context) return null
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, 64, 32)
  context.fillStyle = COLOURWAYS[0].edge
  context.fillRect(0, 13, 64, 6)
  context.fillStyle = COLOURWAYS[0].contour
  context.fillRect(30, 0, 4, 32)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

const AXIS = new THREE.Vector3()
const TURN = new THREE.Quaternion()

export function Ball({ hole, session }: { hole: Hole; session: Session }) {
  const ball = useRef<THREE.Mesh>(null)
  const last = useRef({ x: 0, z: 0, primed: false })
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: stripes(),
        roughness: 0.25,
        metalness: 0.05,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.35,
      }),
    [],
  )
  const trail = useMemo(() => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(TRAIL * 2 * 3), 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(TRAIL * 2 * 3), 3))
    const indices: number[] = []
    for (let k = 0; k < TRAIL - 1; k += 1) indices.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2)
    geometry.setIndex(indices)
    return {
      geometry,
      points: Array.from({ length: TRAIL }, () => new THREE.Vector3()),
    }
  }, [])
  useEffect(
    () => () => {
      material.map?.dispose()
      material.dispose()
      trail.geometry.dispose()
    },
    [material, trail],
  )

  useFrame(() => {
    const mesh = ball.current
    if (!mesh) return
    const state = session.ball
    let x = state.x
    let z = state.z
    let y = height(hole, x, z) + BALL_RADIUS
    let scale = 1
    const t = session.phaseTime

    if (session.phase === 'fall') {
      y -= 2.8 * t * t
      scale = Math.max(0.2, 1 - t * 0.6)
    } else if (session.phase === 'sunk') {
      const slide = Math.min(1, t * 6)
      x += (session.cupAt.x - x) * slide
      z += (session.cupAt.z - z) * slide
      y = height(hole, x, z) + BALL_RADIUS - Math.min(1, t * 3) * 0.2
    }
    mesh.position.set(x, y, z)
    mesh.scale.setScalar(scale)

    // Rolling: turn about the axis across the direction of travel.
    const memory = last.current
    const dx = x - memory.x
    const dz = z - memory.z
    const moved = Math.hypot(dx, dz)
    if (memory.primed && moved > 1e-5 && moved < 1) {
      AXIS.set(dz, 0, -dx).normalize()
      TURN.setFromAxisAngle(AXIS, moved / BALL_RADIUS)
      mesh.quaternion.premultiply(TURN)
    }
    memory.x = x
    memory.z = z
    memory.primed = true

    // The trail: shift back, put the ball at the head, rebuild the ribbon.
    const { points, geometry } = trail
    const resting = session.phase === 'aim' || session.phase === 'gimme'
    for (let k = TRAIL - 1; k > 0; k -= 1) points[k].copy(resting ? mesh.position : points[k - 1])
    points[0].set(x, y - BALL_RADIUS + 0.01, z)
    const position = geometry.getAttribute('position') as THREE.BufferAttribute
    const colour = geometry.getAttribute('color') as THREE.BufferAttribute
    const tint = color(COLOURWAYS[hole.tint].edge)
    for (let k = 0; k < TRAIL; k += 1) {
      const a = points[Math.max(0, k - 1)]
      const b = points[Math.min(TRAIL - 1, k + 1)]
      let sx = b.z - a.z
      let sz = -(b.x - a.x)
      const length = Math.hypot(sx, sz) || 1
      const width = BALL_RADIUS * 0.9 * (1 - k / TRAIL)
      sx = (sx / length) * width
      sz = (sz / length) * width
      const p = points[k]
      position.setXYZ(k * 2, p.x + sx, p.y, p.z + sz)
      position.setXYZ(k * 2 + 1, p.x - sx, p.y, p.z - sz)
      const fade = (1 - k / TRAIL) ** 2 * 2.2
      colour.setXYZ(k * 2, tint.r * fade, tint.g * fade, tint.b * fade)
      colour.setXYZ(k * 2 + 1, tint.r * fade, tint.g * fade, tint.b * fade)
    }
    position.needsUpdate = true
    colour.needsUpdate = true
  })

  return (
    <group>
      <mesh ref={ball} material={material}>
        <sphereGeometry args={[BALL_RADIUS, 28, 20]} />
      </mesh>
      <mesh geometry={trail.geometry} frustumCulled={false} renderOrder={3}>
        <meshBasicMaterial
          vertexColors
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}
