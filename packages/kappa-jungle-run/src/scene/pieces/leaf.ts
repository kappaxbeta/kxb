import * as THREE from 'three'
import type { Slab } from '../../course'
import { Kit, stick } from '../kit'
import { DEEP } from './growth'

/** A leaf the size of a boat, on a stalk that comes up out of the mist. */
export function leaf(slab: Slab, kit: Kit): void {
  const long = slab.s1 - slab.s0
  const across = 6
  const along = Math.max(6, Math.round(long / 1.4))
  const shape = new THREE.PlaneGeometry(2, 1, across, along).rotateX(-Math.PI / 2).translate(0, 0, -0.5)
  const at = shape.getAttribute('position')
  for (let n = 0; n < at.count; n += 1) {
    const out = -at.getZ(n)
    const u = at.getX(n)
    // Square-shouldered: a leaf that came to a point would lie about where its edge is.
    const width = slab.half * 1.12 * Math.min(1, 0.72 + 1.4 * Math.sqrt(Math.max(0, Math.min(out, 1 - out))))
    at.setXYZ(n, u * width, Math.abs(u) ** 3 * 0.3 - 0.03, -out * long)
  }
  const pale = '#c8f06a'
  kit.add(shape, (f) => (Math.abs(f.at.x) < slab.half * 0.2 ? pale : Math.floor(-f.at.z / 0.9 + Math.abs(f.at.x)) % 2 === 0 ? '#5fc24a' : '#74d357'), { speckle: 0.05, glow: 0.06 })
  const under = new THREE.PlaneGeometry(slab.half * 1.8, long * 0.92, 1, 3).rotateX(Math.PI / 2).translate(0, -0.22, -long / 2)
  kit.add(under, '#3c8a38')
  kit.add(stick(new THREE.Vector3(0, -0.12, -0.3), new THREE.Vector3(0, -0.12, -long + 0.3), 0.16, 0.1, 5), pale)
  const root = new THREE.Vector3(kit.between(-2, 2), -DEEP, -long / 2 + 3)
  const bow = new THREE.Vector3(root.x * 0.3, -DEEP * 0.45, -long / 2 + 0.6)
  kit.add(stick(root, bow, 0.42, 0.34), '#4d9440')
  kit.add(stick(bow, new THREE.Vector3(0, -0.1, -long / 2), 0.34, 0.22), '#5aa84a')
}
