import * as THREE from 'three'
import type { Slab } from '../../course'
import { box, Kit, stick } from '../kit'
import { MOSS, someOf, vine } from './growth'

/** A carved slab hanging from the canopy, which is why it swings. */
export function raft(slab: Slab, kit: Kit): void {
  const long = slab.s1 - slab.s0
  const wide = slab.half * 2
  kit.add(box(wide, 0.5, long, 0, -0.25, -long / 2, [2, 1, 3]), (f) => (f.up > 0.5 ? '#cfc7a0' : '#8f8a70'), { rough: 0.03 })
  kit.add(box(wide * 0.62, 0.04, long * 0.7, 0, 0.0, -long / 2), someOf(kit, MOSS))
  // The gold band is only on things that move.
  for (const z of [-0.18, -long + 0.18]) kit.add(box(wide + 0.08, 0.2, 0.36, 0, -0.08, z), '#ffcf4a', { glow: 0.35 })
  kit.add(box(wide * 0.7, 0.5, long * 0.7, 0, -0.7, -long / 2), '#7d7a66', { rough: 0.08 })
  for (const side of [-1, 1]) {
    for (const z of [-0.5, -long + 0.5]) {
      const foot = new THREE.Vector3(side * (wide / 2 - 0.12), -0.1, z)
      kit.add(stick(foot, new THREE.Vector3(side * (wide / 2 + 1.2), 26, z), 0.075, 0.075, 4), '#7a8f45')
      kit.add(new THREE.OctahedronGeometry(0.2).translate(foot.x, 0.1, z), '#ffcf4a', { glow: 0.35 })
    }
    vine(kit, side * wide * 0.4, -0.5, -long * kit.random(), kit.between(1, 2.4))
  }
}
