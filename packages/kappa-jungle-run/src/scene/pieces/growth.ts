import * as THREE from 'three'
import { blade, box, ink, stick, type Kit } from '../kit'

/** What grows on everything here, and what holds everything up. */

export const MOSS = ['#7cc142', '#8fd24a', '#6bb03a'] as const
export const STONE = ['#a9ab98', '#9a9d8c', '#b8b7a2'] as const
export const BARK = ['#7a5233', '#6b452a', '#8a6040'] as const

/** How far down things go before the mist has them. */
export const DEEP = 20

export const someOf = <T>(kit: Kit, from: readonly T[]): T => from[Math.floor(kit.random() * from.length)]

/** A few blades of grass standing on a top. */
export function tuft(kit: Kit, x: number, y: number, z: number, tall = 0.55): void {
  const many = 3 + Math.floor(kit.random() * 3)
  for (let n = 0; n < many; n += 1) {
    const leaf = blade(tall * kit.between(0.7, 1.3), 0.13, 0.05, 2)
      .rotateY(kit.random() * 6.3)
      .translate(x + kit.between(-0.15, 0.15), y - 0.03, z + kit.between(-0.15, 0.15))
    kit.add(leaf, someOf(kit, ['#9be052', '#6fbf3c', '#b4ea66']), { wind: (at) => Math.max(0, at.y - y) * 0.7 })
  }
}

/** A flower, so that not everything is green. */
export function flower(kit: Kit, x: number, y: number, z: number): void {
  const colour = someOf(kit, ['#ff6f91', '#ffd84d', '#ff9a4d', '#c98bff', '#ffffff'])
  const wind = (at: THREE.Vector3) => Math.max(0, at.y - y) * 0.6
  kit.add(stick(new THREE.Vector3(x, y, z), new THREE.Vector3(x, y + 0.34, z), 0.025, 0.02, 3), '#5da83a', { wind })
  kit.add(new THREE.OctahedronGeometry(0.12).scale(1.25, 0.6, 1.25).translate(x, y + 0.38, z), colour, { wind, glow: 0.25 })
}

/** Vines over an edge. */
export function vine(kit: Kit, x: number, y: number, z: number, long: number): void {
  const parts = 4
  let from = new THREE.Vector3(x, y, z)
  for (let n = 1; n <= parts; n += 1) {
    const to = new THREE.Vector3(x + kit.between(-0.12, 0.12), y - (long * n) / parts, z + kit.between(-0.12, 0.12))
    kit.add(stick(from, to, 0.05, 0.04, 3), '#4f8f35', { wind: (at) => (y - at.y) * 0.25 })
    const leaf = new THREE.OctahedronGeometry(0.16).scale(1, 0.35, 0.8).rotateY(kit.random() * 6).translate(to.x, to.y + 0.1, to.z)
    kit.add(leaf, someOf(kit, MOSS), { wind: (at) => (y - at.y) * 0.25 })
    from = to
  }
}

/** A square stone leg, in courses, down into the mist. */
export function leg(kit: Kit, x: number, y: number, z: number, wide: number, deep = wide): void {
  let top = y
  while (top > y - DEEP) {
    const tall = kit.between(1.6, 2.8)
    const by = kit.between(0.86, 1.02)
    kit.add(box(wide * by, tall, deep * by, x, top - tall / 2, z), (f) => (f.at.y > y - 5 && f.at.x < x - wide * 0.3 ? '#86a35c' : someOf(kit, ['#8b8f80', '#7d8274', '#989a88'])), { rough: 0.07 })
    top -= tall
  }
}

/** Leans a finished piece up along its length: `rise` over `long`. */
export function lean(geometry: THREE.BufferGeometry, long: number, rise: number): THREE.BufferGeometry {
  if (rise === 0) return geometry
  const at = geometry.getAttribute('position')
  for (let n = 0; n < at.count; n += 1) at.setY(n, at.getY(n) + rise * Math.min(1, Math.max(0, -at.getZ(n) / long)))
  return geometry
}

export const mossy = (kit: Kit) => ink(someOf(kit, MOSS))
