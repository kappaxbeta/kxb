import * as THREE from 'three'
import type { Slab } from '../../course'
import { box, Kit, stick } from '../kit'
import { leg, someOf, tuft } from './growth'

const PLANKS = ['#c08a52', '#b07a44', '#cf9b62', '#a26f3e'] as const

/** Planks and rope. The lanterns hang off the sides, where nobody has to look round them. */
export function bridge(slab: Slab, kit: Kit): void {
  const long = slab.s1 - slab.s0
  const wide = slab.half * 2
  const many = Math.round(long / 0.62)
  const each = long / many
  for (let n = 0; n < many; n += 1) {
    const plank = box(wide + kit.between(-0.16, 0.1), 0.15, each - 0.09, kit.between(-0.05, 0.05), -0.085, -each * (n + 0.5)).rotateY(0)
    kit.add(plank, n < 2 || n >= many - 2 ? '#ecca94' : someOf(kit, PLANKS), { rough: 0.018, speckle: 0.06 })
  }
  for (const side of [-1, 1]) {
    kit.add(box(0.14, 0.18, long, side * (wide / 2 - 0.35), -0.26, -long / 2), '#7a5230')
    const posts = Math.max(2, Math.round(long / 4.6))
    const x = side * (wide / 2 + 0.06)
    for (let n = 0; n <= posts; n += 1) {
      const z = -0.25 - ((long - 0.5) * n) / posts
      kit.add(new THREE.CylinderGeometry(0.09, 0.11, 1.15, 6).translate(x, 0.3, z), '#8a5c36')
      if (n % 2 === 1) {
        kit.add(new THREE.OctahedronGeometry(0.17).scale(1, 1.25, 1).translate(x + side * 0.24, 0.42, z), '#ffd277', { glow: 1 })
      }
      if (n === posts) continue
      const next = z - (long - 0.5) / posts
      for (let i = 0; i < 4; i += 1) {
        const sag = (t: number) => 0.8 - Math.sin(t * Math.PI) * 0.3
        const from = new THREE.Vector3(x, sag(i / 4), z + ((next - z) * i) / 4)
        const to = new THREE.Vector3(x, sag((i + 1) / 4), z + ((next - z) * (i + 1)) / 4)
        kit.add(stick(from, to, 0.04, 0.04, 4), '#d9bd84')
      }
    }
  }
  for (const z of [-0.8, -long + 0.8]) leg(kit, 0, -0.35, z, 1.7, 1.2)
  if (long > 26) leg(kit, 0, -0.35, -long / 2, 1.5, 1.1)
  for (let n = 0; n < long / 5; n += 1) tuft(kit, (kit.random() < 0.5 ? -1 : 1) * (wide / 2 - 0.15), 0, -kit.between(0.4, long - 0.4), 0.25)
}
