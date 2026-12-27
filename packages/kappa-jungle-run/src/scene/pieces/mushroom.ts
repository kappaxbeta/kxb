import * as THREE from 'three'
import type { Slab } from '../../course'
import { Kit, stick } from '../kit'
import { DEEP, someOf } from './growth'

const CAPS = [
  ['#ff5a5f', '#ff7b72'],
  ['#ff6fae', '#ff8dc2'],
  ['#8f6bff', '#a586ff'],
  ['#ff9340', '#ffa95e'],
] as const

/** A mushroom that throws. Loud colours and white spots: no other floor has either. */
export function mushroom(slab: Slab, kit: Kit): void {
  const long = slab.s1 - slab.s0
  const [cap, light] = someOf(kit, CAPS)
  const r = slab.half * 1.2
  const middle = -long / 2
  const line = [[0, 0.02], [0.5, 0], [0.8, -0.12], [0.98, -0.42], [1, -0.7], [0.93, -0.86], [0.3, -0.72], [0, -0.7]].map(([x, y]) => new THREE.Vector2(x * r, y))
  const lathe = new THREE.LatheGeometry(line, 18).scale(1, 1, long / (r * 2) + 0.05).translate(0, 0, middle)
  kit.add(lathe, (f) => (f.at.y < -0.72 ? '#ffe9c9' : f.up > 0.8 ? light : cap), { glow: 0.42, speckle: 0.05 })
  for (let n = 0; n < 9; n += 1) {
    const turn = (n / 9) * Math.PI * 2 + kit.between(-0.2, 0.2)
    const out = n % 3 === 0 ? 0.4 : 0.76
    const size = kit.between(0.16, 0.32)
    kit.add(new THREE.CylinderGeometry(size, size * 1.1, 0.08, 8).translate(Math.cos(turn) * out * r, 0.0 - (out > 0.6 ? 0.07 : 0), middle + Math.sin(turn) * out * long * 0.5), '#fff8ea', { glow: 0.5, speckle: 0.02 })
  }
  const knee = new THREE.Vector3(kit.between(-0.6, 0.6), -DEEP * 0.5, middle + 0.5)
  kit.add(stick(new THREE.Vector3(0, -0.6, middle), knee, 0.75, 0.5, 9), '#f6e2c0', { glow: 0.12 })
  kit.add(stick(knee, new THREE.Vector3(0, -DEEP, middle), 0.95, 0.75, 9), '#e2c9a4')
  kit.add(new THREE.CylinderGeometry(0.72, 0.95, 0.24, 10).translate(0, -1.5, middle), '#fff1d6', { glow: 0.2 })
}
