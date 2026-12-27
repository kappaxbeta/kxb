import * as THREE from 'three'
import { PLANTS } from '../village'
import { Kit, type Look } from './kit'

/** What grows, in three pieces that are scaled apart: the sprout, the green part, and what is taken from it. */
const STEM: Look = { colour: '#1fc99a', edge: 0.2, sway: 1 }
const TRUNK: Look = { colour: '#c99ae8', edge: 0.35 }

function petals(kit: Kit, kind: string): void {
  const { colour, second } = PLANTS[kind]
  const petal: Look = { colour, glow: 0.45, edge: 0.5, sway: 1 }
  const heart: Look = { colour: second, glow: 0.8, edge: 0, sway: 1 }
  const y = 0.52
  if (kind === 'tulip') {
    // Drawn in as few pixels as a tulip can be.
    kit.box(0, y, 0, 0.26, 0.2, 0.26, petal)
    for (const [x, z] of [[-0.1, -0.1], [0.1, 0.1], [-0.1, 0.1], [0.1, -0.1]]) kit.box(x, y + 0.2, z, 0.09, 0.09, 0.09, petal)
    kit.box(0, y + 0.2, 0, 0.08, 0.05, 0.08, heart)
  } else if (kind === 'daisy') {
    for (let index = 0; index < 8; index += 1) kit.at(0, y + 0.06, 0, (index * Math.PI) / 4, 0.35).box(0, 0, 0.17, 0.09, 0.03, 0.2, petal)
    kit.at().drum(0, y + 0.03, 0, 0.09, 0.07, 0.08, 8, heart)
  } else if (kind === 'poppy') {
    kit.drum(0, y, 0, 0.06, 0.24, 0.16, 6, petal).drum(0, y + 0.1, 0, 0.08, 0.05, 0.12, 6, heart)
  } else if (kind === 'lily') {
    for (let index = 0; index < 6; index += 1) kit.at(0, y, 0, (index * Math.PI) / 3, 0.9).drum(0, 0, 0, 0.07, 0, 0.34, 4, petal)
    kit.at().ball(0, y + 0.1, 0, 0.06, 0.09, 0.06, heart, 8)
  } else {
    // A rose that came apart in transit: three slices, none of them quite over the others.
    kit.box(-0.03, y, 0.02, 0.28, 0.09, 0.28, petal).box(0.05, y + 0.09, -0.02, 0.26, 0.05, 0.26, heart).box(-0.02, y + 0.14, 0, 0.22, 0.09, 0.22, petal).box(0.03, y + 0.23, 0.02, 0.12, 0.06, 0.12, petal)
  }
}

function crown(kit: Kit, kind: string): void {
  const { second } = PLANTS[kind]
  const leaves: Look = { colour: second, edge: 0.4, sway: 0.35 }
  if (kind === 'palm') {
    for (let ring = 0; ring < 6; ring += 1) kit.drum(Math.sin(ring * 0.32) * 0.3, ring * 0.38, 0, 0.17 - ring * 0.012, 0.13 - ring * 0.01, 0.38, 7, { ...TRUNK, sway: 0.15 })
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2
      const [s, c] = [Math.sin(angle), Math.cos(angle)]
      const at = (r: number, h: number, side: number): [number, number, number] => [0.3 + s * r + c * side, 2.28 + h, c * r - s * side]
      kit.quad(at(0, 0, -0.07), at(0, 0, 0.07), at(0.75, 0.26, 0.2), at(0.75, 0.26, -0.2), leaves, 0.4, 0.8)
      kit.quad(at(0.75, 0.26, -0.2), at(0.75, 0.26, 0.2), at(1.45, -0.25, 0.03), at(1.45, -0.25, -0.03), leaves, 0.4, 0.8)
    }
    return
  }
  kit.drum(0, 0, 0, 0.18, 0.12, 0.95, 6, TRUNK)
  if (kind === 'peach') kit.ball(0, 1.6, 0, 0.8, 0.75, 0.8, leaves, 10).ball(0.45, 1.35, 0.25, 0.45, 0.42, 0.45, leaves, 8)
  if (kind === 'lemon') kit.drum(0, 0.8, 0, 0.85, 0.5, 0.55, 8, leaves).drum(0, 1.35, 0, 0.65, 0.3, 0.5, 8, leaves).drum(0, 1.85, 0, 0.42, 0, 0.5, 8, leaves)
  if (kind === 'melon') kit.box(0, 0.9, 0, 1.3, 0.6, 1.3, leaves).box(0.1, 1.5, -0.05, 0.95, 0.5, 0.95, leaves).box(-0.05, 2, 0.05, 0.5, 0.35, 0.5, leaves)
  if (kind === 'plum') kit.drum(0, 0.75, 0, 0.35, 0.95, 0.7, 5, leaves).drum(0, 1.45, 0, 0.95, 0.1, 0.8, 5, leaves)
}

function crop(kit: Kit, kind: string): void {
  const look: Look = { colour: PLANTS[kind].colour, glow: 0.6, edge: 0.5 }
  // Three of them, where they can be seen from the south.
  const spots: [number, number, number][] = kind === 'palm' ? [[0.12, 2.12, 0.2], [0.5, 2.1, 0.16], [0.3, 2.04, 0.3]] : [[-0.5, 1.3, 0.62], [0.12, 1.62, 0.72], [0.62, 1.2, 0.6]]
  for (const [x, y, z] of spots) {
    kit.at(x, y, z)
    if (kind === 'peach') kit.ball(0, 0, 0, 0.17, 0.16, 0.17, look, 8)
    if (kind === 'lemon') kit.ball(0, 0, 0, 0.12, 0.18, 0.12, look, 6)
    if (kind === 'palm') kit.drum(0, -0.05, 0, 0.17, 0.17, 0.07, 12, look)
    if (kind === 'melon') kit.box(0, -0.15, 0, 0.3, 0.3, 0.3, look)
    if (kind === 'plum') kit.drum(0, 0, 0, 0.16, 0, 0.2, 4, look).drum(0, -0.2, 0, 0, 0.16, 0.2, 4, look)
  }
}

export type Part = 'sprout' | 'body' | 'crop'
const made = new Map<string, THREE.BufferGeometry>()
export function plantGeometry(kind: string, part: Part): THREE.BufferGeometry {
  const name = part === 'sprout' ? part : `${kind}:${part}`
  let geometry = made.get(name)
  if (!geometry) {
    const kit = new Kit()
    const { tree } = PLANTS[kind]
    if (part === 'sprout') kit.box(0, 0, 0, 0.26, 0.05, 0.26, { colour: '#a67cf0', edge: 0.4 }).box(0, 0.05, 0, 0.05, 0.16, 0.05, STEM).box(0.07, 0.18, 0, 0.12, 0.05, 0.08, STEM).box(-0.07, 0.14, 0, 0.12, 0.05, 0.08, STEM)
    else if (part === 'body') {
      if (tree) crown(kit, kind)
      else kit.box(0, 0, 0, 0.05, 0.54, 0.05, STEM).box(0.1, 0.16, 0, 0.18, 0.04, 0.09, STEM).box(-0.1, 0.27, 0, 0.18, 0.04, 0.09, STEM)
    } else if (tree) crop(kit, kind)
    else petals(kit, kind)
    made.set(name, (geometry = kit.build()))
  }
  return geometry
}
