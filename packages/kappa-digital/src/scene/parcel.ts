import type * as THREE from 'three'
import { WRAPS } from '../village'
import { Kit } from './kit'

/** A present: a box, a ribbon both ways round, and a bow that took three tries. */
export function addParcel(kit: Kit, wrap: number, size: number): void {
  const { paper, ribbon } = WRAPS[wrap]
  const band = { colour: ribbon, glow: 0.45, edge: 0.2 }
  const high = size * 0.8
  kit.box(0, 0, 0, size, high * 0.78, size, { colour: paper, edge: 0.5 }).box(0, high * 0.78, 0, size * 1.08, high * 0.22, size * 1.08, { colour: paper, edge: 0.8 })
  for (const [w, d] of [[size * 0.18, size * 1.1], [size * 1.1, size * 0.18]]) kit.box(0, 0, 0, w, high + 0.012, d, band)
  for (const side of [-1, 1]) kit.at(side * size * 0.16, high + size * 0.1, 0, 0.3 * side, 0, side * -0.5).box(0, -size * 0.09, 0, size * 0.32, size * 0.18, size * 0.14, band)
  kit.at().box(0, high, 0, size * 0.14, size * 0.16, size * 0.16, band)
}

const made = new Map<number, THREE.BufferGeometry>()
export function parcelGeometry(wrap: number): THREE.BufferGeometry {
  let geometry = made.get(wrap)
  if (!geometry) {
    const kit = new Kit()
    addParcel(kit, wrap, 0.62)
    made.set(wrap, (geometry = kit.build()))
  }
  return geometry
}
