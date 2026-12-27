import * as THREE from 'three'
import type { TreatKind } from '../village'
import { Kit, type Look } from './kit'

const lit = (colour: string): Look => ({ colour, glow: 1, edge: 0 })
const TIN: Look = { colour: '#c9d3ff', edge: 0.7 }
const DARK: Look = { colour: '#2a1a5e', edge: 0.5 }

let robot: THREE.BufferGeometry | null = null
/** The robot on the corner: a tin box on a wheel, in a hat, so that nobody recognises it. */
export function robotGeometry(): THREE.BufferGeometry {
  if (robot) return robot
  const kit = new Kit()
  kit.at(0, 0.24, 0, Math.PI / 2).ring(0, 0, 0, 0.24, 0.1, 0.2, DARK).at()
  kit.box(0, 0.42, 0, 0.66, 0.7, 0.46, TIN).box(0, 0.52, 0.24, 0.42, 0.36, 0.04, DARK)
  for (let row = 0; row < 3; row += 1) kit.box(-0.08 + row * 0.03, 0.58 + row * 0.1, 0.27, 0.24 - row * 0.06, 0.04, 0.02, lit(['#05ffa1', '#fffb96', '#ff71ce'][row]))
  kit.box(0, 1.12, 0, 0.16, 0.1, 0.16, DARK).box(0, 1.2, 0, 0.6, 0.42, 0.44, TIN).box(0, 1.28, 0.22, 0.48, 0.2, 0.04, DARK)
  // Two eyes that do not agree on where the police are.
  kit.box(-0.12, 1.34, 0.25, 0.1, 0.1, 0.03, lit('#05ffa1')).box(0.13, 1.33, 0.25, 0.1, 0.06, 0.03, lit('#05ffa1'))
  for (const side of [-1, 1]) kit.at(side * 0.42, 1, 0, 0, -0.5 * (side + 1), side * 0.12).box(0, -0.5, 0, 0.12, 0.5, 0.12, TIN).box(0, -0.62, 0, 0.18, 0.14, 0.18, DARK)
  kit.at().box(0, 1.62, 0, 0.86, 0.05, 0.72, { colour: '#7a4dff', edge: 0.5 }).box(0, 1.67, 0, 0.5, 0.24, 0.42, { colour: '#7a4dff', edge: 0.5 }).box(0, 1.69, 0, 0.52, 0.07, 0.44, lit('#05ffa1'))
  return (robot = kit.build())
}

const made = new Map<TreatKind, THREE.BufferGeometry>()
/** What it has in the drawer: a leaf, a rocket, and a very small picture of the sun. */
export function treatGeometry(kind: TreatKind): THREE.BufferGeometry {
  let geometry = made.get(kind)
  if (geometry) return geometry
  const kit = new Kit()
  if (kind === 'weed') {
    for (const [turn, long] of [[0, 0.8], [0.55, 0.68], [-0.55, 0.68], [1.1, 0.5], [-1.1, 0.5], [1.75, 0.3], [-1.75, 0.3]]) {
      const wide = long * 0.13
      kit.at(0, 0.3, 0, 0, 0, turn).slab([[0, 0], [wide, long * 0.4], [wide * 0.7, long * 0.72], [0, long], [-wide * 0.7, long * 0.72], [-wide, long * 0.4]], null, 0, 0.06, { colour: '#35e06a', edge: 0.6, glow: 0.2 })
    }
    kit.at().box(0, 0, 0, 0.05, 0.34, 0.05, { colour: '#1f9d55' })
  } else if (kind === 'firework') {
    kit.box(0.17, 0, -0.06, 0.05, 1, 0.05, { colour: '#8a5a3c' })
    for (let band = 0; band < 3; band += 1) kit.drum(0, 0.3 + band * 0.16, 0, 0.15, 0.15, 0.16, 10, lit(['#ff4fb0', '#fffb96', '#01cdfe'][band]))
    kit.drum(0, 0.78, 0, 0.2, 0, 0.28, 10, { colour: '#7a4dff', edge: 0.5 }).box(0, 0.16, 0, 0.03, 0.14, 0.03, lit('#ff9a3c'))
  } else {
    kit.box(0, 0, 0, 0.8, 0.8, 0.05, { colour: '#fff6fd', edge: 0.6 })
    for (let ray = 0; ray < 8; ray += 1) kit.at(0, 0.4, 0.03, 0, 0, (ray / 8) * Math.PI * 2).box(0, 0.2, 0, 0.07, 0.13, 0.03, lit(['#ff71ce', '#01cdfe', '#05ffa1', '#b967ff'][ray % 4]))
    kit.at().ring(0, 0.4, 0.04, 0.18, 0, 0.04, lit('#fffb96')).box(-0.06, 0.43, 0.07, 0.04, 0.06, 0.02, DARK).box(0.06, 0.43, 0.07, 0.04, 0.06, 0.02, DARK).box(0, 0.33, 0.07, 0.14, 0.03, 0.02, DARK)
  }
  made.set(kind, (geometry = kit.build()))
  return geometry
}
