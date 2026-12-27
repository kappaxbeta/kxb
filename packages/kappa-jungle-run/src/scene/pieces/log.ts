import * as THREE from 'three'
import type { Slab } from '../../course'
import { Kit, stick } from '../kit'
import { BARK, leg, MOSS, someOf, tuft, vine } from './growth'

/** A fallen tree. Flattened on top, because he runs on a box however round it looks. */
export function log(slab: Slab, kit: Kit): void {
  const long = slab.s1 - slab.s0
  const r = slab.half * 1.12
  const trunk = new THREE.CylinderGeometry(r, r * 1.08, long, 12, Math.round(long / 1.6), true).rotateX(-Math.PI / 2).scale(1, 0.82, 1)
  const at = trunk.getAttribute('position')
  for (let n = 0; n < at.count; n += 1) at.setY(n, Math.min(at.getY(n), r * 0.7))
  trunk.translate(0, -r * 0.7, -long / 2)
  kit.add(trunk, (f) => (f.up > 0.75 ? (kit.random() < 0.7 ? someOf(kit, MOSS) : '#a27648') : someOf(kit, BARK)), { rough: 0.05, speckle: 0.14 })
  for (const end of [0.01, -long - 0.01]) {
    const face = end > 0 ? 1 : -1
    for (const [size, colour] of [[1, '#6b452a'], [0.86, '#e8c48c'], [0.6, '#d3a468'], [0.36, '#e8c48c'], [0.15, '#b98a52']] as const) {
      const ring = new THREE.CircleGeometry(r * size, 12).scale(1, 0.82, 1)
      const ringAt = ring.getAttribute('position')
      for (let n = 0; n < ringAt.count; n += 1) ringAt.setY(n, Math.min(ringAt.getY(n), r * 0.7))
      kit.add(ring.rotateY(face > 0 ? 0 : Math.PI).translate(0, -r * 0.7, end + face * (1.1 - size) * 0.03), colour, { speckle: 0.04 })
    }
  }
  for (let n = 0; n < long / 3.5; n += 1) {
    const side = kit.random() < 0.5 ? -1 : 1
    const z = -kit.between(1, long - 1)
    if (kit.random() < 0.5) {
      // Shelf fungus, which lights the way at night.
      for (let i = 0; i < 3; i += 1) kit.add(new THREE.CylinderGeometry(0.24 - i * 0.05, 0.1, 0.1, 7).translate(side * r * 0.98, -r * (0.5 + i * 0.25), z + i * 0.2), '#ffb868', { glow: 0.8 })
    } else {
      const from = new THREE.Vector3(side * r * 0.7, -r * 0.6, z)
      kit.add(stick(from, from.clone().add(new THREE.Vector3(side * kit.between(0.7, 1.3), kit.between(-0.2, 0.3), -0.4)), 0.17, 0.09, 5), someOf(kit, BARK))
    }
    tuft(kit, side * r * 0.55, 0, z - 0.5, 0.3)
  }
  for (let n = 0; n < long / 4; n += 1) vine(kit, (kit.random() < 0.5 ? -1 : 1) * r, -r * 0.7, -kit.between(0.5, long - 0.5), kit.between(1.2, 3))
  for (const z of [-1.1, -long + 1.1]) leg(kit, 0, -r * 1.35, z, 1.5, 1.3)
}
