'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { color, TINTS } from './palette'
import type { Session } from './session'
import { RING_RADIUS } from './tower'

/**
 * The rings, drawn: one instanced mesh, matrices written every frame.
 *
 * A ring is a six-sided torus standing in the plane of the tower. A round one
 * spinning on its own axis would look perfectly still, so the corners are what
 * show it rolling. Taking a ladder it tips forward and turns over, which is the
 * warning that one is coming down at you.
 */

const MAX_RINGS = 32

export function RingsView({ session }: { session: Session }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const geometry = useMemo(() => new THREE.TorusGeometry(RING_RADIUS * 0.78, RING_RADIUS * 0.22, 6, 6), [])
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: color(TINTS[0].ring, 2.1) }), [])
  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  const matrix = useMemo(() => new THREE.Matrix4(), [])
  const turn = useMemo(() => new THREE.Quaternion(), [])
  const euler = useMemo(() => new THREE.Euler(), [])
  const place = useMemo(() => new THREE.Vector3(), [])
  const scale = useMemo(() => new THREE.Vector3(1, 1, 1), [])

  useFrame(() => {
    const target = mesh.current
    if (!target) return
    material.color.set(TINTS[session.tower.tint].ring).multiplyScalar(2.1)
    const rings = session.rings
    const count = Math.min(rings.length, MAX_RINGS)
    for (let index = 0; index < count; index += 1) {
      const ring = rings[index]
      euler.set(ring.state === 'ladder' ? Math.PI / 2 - 0.3 : 0, 0, ring.spin)
      turn.setFromEuler(euler)
      place.set(ring.x, ring.y, 0.15)
      matrix.compose(place, turn, scale)
      target.setMatrixAt(index, matrix)
    }
    target.count = count
    target.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={mesh} args={[geometry, material, MAX_RINGS]} frustumCulled={false} />
}
