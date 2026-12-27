import * as THREE from 'three'
import type { Flower } from '../village'
import { bendable } from './bend'

/**
 * Flowers, built rather than fetched: the forest kit has every tree and no
 * flower. A few boxes and cones painted two colours, which at the size a
 * flower is on a phone is exactly what a flower is.
 */
let paint: THREE.MeshLambertMaterial | null = null
const shapes = new Map<string, THREE.BufferGeometry>()

function painted(shape: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const flat = shape.toNonIndexed()
  const colour = new THREE.Color(hex)
  const count = flat.getAttribute('position').count
  const colours = new Float32Array(count * 3)
  for (let n = 0; n < count; n += 1) colours.set([colour.r, colour.g, colour.b], n * 3)
  flat.setAttribute('color', new THREE.BufferAttribute(colours, 3))
  flat.deleteAttribute('uv')
  shape.dispose()
  return flat
}

function weld(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const total = parts.reduce((sum, part) => sum + part.getAttribute('position').count, 0)
  const [place, normal, colour] = [new Float32Array(total * 3), new Float32Array(total * 3), new Float32Array(total * 3)]
  let offset = 0
  for (const part of parts) {
    place.set(part.getAttribute('position').array, offset)
    normal.set(part.getAttribute('normal').array, offset)
    colour.set(part.getAttribute('color').array, offset)
    offset += part.getAttribute('position').count * 3
    part.dispose()
  }
  const whole = new THREE.BufferGeometry()
  whole.setAttribute('position', new THREE.BufferAttribute(place, 3))
  whole.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
  whole.setAttribute('color', new THREE.BufferAttribute(colour, 3))
  return whole
}

const STEM = '#3f9d4b'
const LEAF = '#55b859'

function sprout(): THREE.BufferGeometry {
  return weld([
    painted(new THREE.CylinderGeometry(0.02, 0.03, 0.16, 5).translate(0, 0.08, 0), STEM),
    painted(new THREE.SphereGeometry(0.07, 5, 3).scale(1, 0.45, 0.6).translate(0.07, 0.15, 0), LEAF),
    painted(new THREE.SphereGeometry(0.07, 5, 3).scale(1, 0.45, 0.6).translate(-0.07, 0.17, 0), LEAF),
  ])
}

function bloom(flower: Flower): THREE.BufferGeometry {
  const [petal, heart] = flower.paint
  const tall = flower.shape === 'tall' ? 0.78 : flower.shape === 'tulip' ? 0.4 : 0.34
  const parts = [
    painted(new THREE.CylinderGeometry(0.02, 0.028, tall, 5).translate(0, tall / 2, 0), STEM),
    painted(new THREE.SphereGeometry(0.1, 5, 3).scale(1, 0.3, 0.5).rotateZ(0.5).translate(0.09, tall * 0.35, 0), LEAF),
    painted(new THREE.SphereGeometry(0.1, 5, 3).scale(1, 0.3, 0.5).rotateZ(-0.5).translate(-0.09, tall * 0.5, 0), LEAF),
  ]
  if (flower.shape === 'tulip') {
    parts.push(painted(new THREE.SphereGeometry(0.1, 6, 4).scale(1, 1.25, 1).translate(0, tall + 0.08, 0), petal))
    parts.push(painted(new THREE.ConeGeometry(0.06, 0.1, 5).translate(0, tall + 0.2, 0), heart))
  } else {
    const [reach, count] = flower.shape === 'tall' ? [0.17, 9] : [0.11, 6]
    for (let n = 0; n < count; n += 1) {
      const turn = (n / count) * Math.PI * 2
      parts.push(painted(new THREE.SphereGeometry(reach * 0.55, 5, 3).scale(1, 0.3, 0.6).translate(reach * 0.75, 0, 0).rotateY(turn).rotateX(-0.5).translate(0, tall + 0.03, 0.02), petal))
    }
    parts.push(painted(new THREE.SphereGeometry(reach * 0.5, 6, 4).scale(1, 0.5, 1).rotateX(-0.5).translate(0, tall + 0.05, 0.04), heart))
  }
  return weld(parts)
}

/** A flower of this sort, in bloom or just up. Shapes are built once and shared. */
export function flowerMesh(flower: Flower, inBloom: boolean): THREE.Mesh {
  const key = inBloom ? flower.id : 'sprout'
  let shape = shapes.get(key)
  if (!shape) shapes.set(key, (shape = inBloom ? bloom(flower) : sprout()))
  paint ??= bendable(new THREE.MeshLambertMaterial({ vertexColors: true }))
  return new THREE.Mesh(shape, paint)
}
