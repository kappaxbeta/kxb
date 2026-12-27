import * as THREE from 'three'
import type { Cover, CoverKind, Island } from '../world'
import { glow } from './glow'
import { LIGHTS } from './palette'
import { free, type Piece } from './stage'

/**
 * Crystals and drums, one draw call each.
 *
 * Barely tapered, because the physics thinks they are straight cylinders and a
 * shot that visibly misses a point of rock should not be stopped by it. They
 * grow in just behind the ring that raises the ground.
 */

const SHAPES: Record<CoverKind, () => THREE.BufferGeometry> = {
  crystal: () => {
    const shaft = new THREE.CylinderGeometry(0.86, 1, 0.86, 6).translate(0, 0.43, 0).toNonIndexed()
    const tip = new THREE.ConeGeometry(0.86, 0.14, 6).translate(0, 0.93, 0).toNonIndexed()
    return join([shaft, tip])
  },
  drum: () => new THREE.CylinderGeometry(0.98, 1.02, 1, 10).translate(0, 0.5, 0).toNonIndexed(),
}

function join(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const made = new THREE.BufferGeometry()
  const all = parts.flatMap((part) => [...(part.getAttribute('position').array as Float32Array)])
  made.setAttribute('position', new THREE.BufferAttribute(new Float32Array(all), 3))
  for (const part of parts) part.dispose()
  return made
}

export function makeCover(island: Island): Piece {
  const object = new THREE.Group()
  const mood = LIGHTS[island.mood]
  const kinds: CoverKind[] = ['crystal', 'drum']
  const sets = kinds.map((kind) => {
    const covers = island.covers.filter((cover) => cover.kind === kind)
    const geometry = SHAPES[kind]()
    geometry.computeVertexNormals()
    const material = glow(kind === 'crystal' ? mood.high : mood.low, { fill: 0.07, rim: 0.42, lines: 0.75 })
    const mesh = new THREE.InstancedMesh(geometry, material, covers.length)
    mesh.frustumCulled = false
    object.add(mesh)
    return { mesh, covers }
  })
  const at = new THREE.Object3D()
  let age = 0

  const pose = (mesh: THREE.InstancedMesh, covers: Cover[]) => {
    covers.forEach((cover, index) => {
      const late = (age * 46 - 10 - Math.hypot(cover.x, cover.z)) / 26
      const up = Math.min(1, Math.max(0.001, late))
      const eased = 1 - (1 - up) ** 3
      at.position.set(cover.x, cover.y, cover.z)
      at.rotation.y = cover.turn
      at.scale.set(cover.r, cover.h * eased, cover.r)
      at.updateMatrix()
      mesh.setMatrixAt(index, at.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }

  return {
    object,
    update(_stage, dt) {
      if (age > 4) return
      age += dt
      for (const { mesh, covers } of sets) pose(mesh, covers)
    },
    dispose: () => {
      free(object)
      for (const { mesh } of sets) mesh.dispose()
    },
  }
}
