import * as THREE from 'three'
import type { Place } from '../village'
import { circle, Kit, type Look } from './kit'

/** The inside of a house: three walls and a floor, open towards whoever is looking. */
const STYLES = [
  { name: 'Mall, 1989', wall: '#ffb8de', low: '#8fe8f5', floor: ['#fff2fb', '#ffc6e8'], light: '#01e6ff' },
  { name: 'Hotel pool', wall: '#8feaf0', low: '#fff2fb', floor: ['#e9fffb', '#7fdcd8'], light: '#ff71ce' },
  { name: 'After hours', wall: '#4a2f9a', low: '#2a1458', floor: ['#1b1040', '#5b3fc0'], light: '#ff71ce' },
  { name: 'Sun desk', wall: '#ffcf9f', low: '#ff9fb8', floor: ['#fff4d8', '#ffb59a'], light: '#b967ff' },
] as const
export const STYLE_NAMES = STYLES.map((one) => one.name)
const OF: Record<string, number> = { 'at:turtle': 1, 'at:butterfly': 0, 'at:dragon': 2, 'at:cowgirl': 3 }

export function roomGeometry(place: Place, style: number, size: { w: number; d: number; mat: number }): THREE.BufferGeometry {
  const { wall, low, floor, light } = STYLES[place === 'home' ? style : (OF[place] ?? 0)]
  const kit = new Kit()
  const { w, d, mat } = size
  const high = 3
  const glow: Look = { colour: light, glow: 1, edge: 0 }
  for (let x = 0.5 - w; x < w; x += 1)
    for (let z = 0.5 - d; z < d; z += 1) kit.quad([x - 0.5, 0, z + 0.5], [x + 0.5, 0, z + 0.5], [x + 0.5, 0, z - 0.5], [x - 0.5, 0, z - 0.5], { colour: floor[(x + z) & 1], edge: 0.12 })
  kit.box(0, 0, -d - 0.1, w * 2 + 0.4, high, 0.2, { colour: wall, edge: 0.3 })
  kit.box(0, 0, -d + 0.02, w * 2, 0.7, 0.06, { colour: low, edge: 0.3 }).box(0, 0.72, -d + 0.03, w * 2, 0.06, 0.06, glow)
  for (const side of [-1, 1]) {
    kit.box(side * (w + 0.1), 0, 0, 0.2, high, d * 2, { colour: wall, edge: 0.3 })
    kit.box(side * (w - 0.02), 0, 0, 0.06, 0.7, d * 2, { colour: low, edge: 0.3 }).box(side * (w - 0.03), 0.72, 0, 0.06, 0.06, d * 2, glow)
    // The front wall is only its two ends, so that the way out is plain.
    kit.box(side * (w / 2 + 0.55), 0, d + 0.1, w - 0.9, 0.3, 0.2, { colour: low, edge: 0.6 })
  }
  kit.box(0, 0, mat + 0.35, 1.8, 0.03, 0.9, glow).box(0, 0.03, mat + 0.35, 1.5, 0.02, 0.6, { colour: '#ffffff', edge: 0.2, glow: 0.4 })
  // A window onto a sunset that is always on.
  kit.at(Math.max(-2.4, 1.6 - w), 1.85, -d + 0.05)
  kit.slab([[-1.3, -0.62], [1.3, -0.62], [1.3, 0.62], [-1.3, 0.62]], null, 0, 0.04, { colour: '#ff8fc8', glow: 1, edge: 0 })
  kit.slab([[-1.3, 0.05], [1.3, 0.05], [1.3, 0.62], [-1.3, 0.62]], null, 0.03, 0.02, { colour: '#8f7bff', glow: 1, edge: 0 })
  kit.slab(circle(0.42, 22, 0.42, -0.1), null, 0.06, 0.02, { colour: '#ffe07a', glow: 1, edge: 0 })
  for (let bar = 0; bar < 4; bar += 1) kit.box(0, -0.2 - bar * 0.1, 0.09, 0.9, 0.025 + bar * 0.008, 0.01, { colour: '#ff8fc8', glow: 1, edge: 0 })
  for (const [x, y, wide, tall] of [[0, -0.7, 2.8, 0.1], [0, 0.62, 2.8, 0.1], [-1.35, -0.7, 0.1, 1.4], [1.35, -0.7, 0.1, 1.4], [0, -0.7, 0.07, 1.4]]) kit.box(x, y, 0.1, wide, tall, 0.1, { colour: '#ffffff', edge: 0.3 })
  return kit.build()
}
