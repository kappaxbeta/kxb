import type { BufferGeometry } from 'three'
import type { BeastKind } from '../rules'
import { Kit, type Look } from './kit'
import { CYAN, GOLD, INK, MARBLE, MINT, PEACH, PINK, VIOLET } from './palette'

/** Everybody with a body, facing +z, small shapes and loud colours. */
const STONE: Look = { colour: MARBLE, marble: 1 }
const DARK: Look = { colour: INK, glow: 1 }

export function person(kit: Kit, s: number, coat: Look, legs: Look, skin: Look, stride = 0.09): void {
  kit.box(-0.07 * s, 0, stride * s, 0.1 * s, 0.32 * s, 0.11 * s, legs).box(0.07 * s, 0, -stride * s, 0.1 * s, 0.32 * s, 0.11 * s, legs)
  kit.box(0, 0.31 * s, 0, 0.3 * s, 0.32 * s, 0.18 * s, coat)
  kit.box(-0.2 * s, 0.36 * s, -stride * 0.8 * s, 0.08 * s, 0.26 * s, 0.1 * s, coat).box(0.2 * s, 0.36 * s, stride * 0.8 * s, 0.08 * s, 0.26 * s, 0.1 * s, coat)
  kit.drum(0, 0.65 * s, 0, 0.085 * s, 0.1 * s, 0.17 * s, 7, skin)
}

/** The arrow off a screen from 1995, a row of pixels at a time: where each row starts, and how wide it is. */
const ARROW: [number, number][] = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 5], [3, 2], [4, 2], [4, 2]]

const MODELS: Record<BeastKind, (kit: Kit) => void> = {
  cube(kit) {
    kit.at(0, 0, 0).box(0, 0.02, 0, 0.7, 0.6, 0.7, { colour: MINT, glow: 0.5 }).box(0, 0.1, 0, 0.76, 0.1, 0.76, { colour: CYAN, glow: 0.35 })
    kit.box(-0.15, 0.34, 0.355, 0.09, 0.13, 0.02, DARK).box(0.15, 0.34, 0.355, 0.09, 0.13, 0.02, DARK).box(0, 0.22, 0.355, 0.2, 0.05, 0.02, DARK)
    // Something it ate.
    kit.box(0.12, 0.62, -0.1, 0.16, 0.05, 0.1, { colour: PINK, glow: 1 })
  },
  cursor(kit) {
    const px = 0.082
    // Leaning back, so that it reads as an arrow from up here.
    kit.at(-0.2, 0.92, -0.18, 0, -0.62)
    ARROW.forEach(([from, wide], row) => {
      kit.box((from + wide / 2) * px, -(row + 1) * px, 0, wide * px, px, 0.11, { colour: '#c9d6ff', glow: 0.8 })
      kit.box((from + wide / 2) * px, -(row + 1) * px - 0.01, -0.05, (wide + 1) * px, px * 1.35, 0.06, DARK)
    })
  },
  dolphin(kit) {
    const skin: Look = { colour: CYAN, glow: 0.4 }
    // Lying along its flight: a drum's own up is forward here.
    kit.at(0, 0.34, 0, 0, Math.PI / 2)
    kit.drum(0, -0.44, 0, 0.03, 0.12, 0.2, 8, skin).drum(0, -0.24, 0, 0.12, 0.19, 0.24, 8, skin).drum(0, 0, 0, 0.19, 0.17, 0.2, 8, skin).drum(0, 0.2, 0, 0.17, 0.08, 0.15, 8, skin).drum(0, 0.35, 0.02, 0.05, 0.03, 0.14, 6, { colour: PINK, glow: 0.7 })
    kit.at(0, 0.46, -0.02).sheet([0, 0, 0.12], [0, 0, -0.12], [0, 0.24, -0.2], [0, 0.22, -0.12], { colour: VIOLET, glow: 0.7 })
    kit.at(0, 0.34, -0.44).sheet([-0.02, 0, 0.06], [0.02, 0, 0.06], [0.26, 0.05, -0.12], [-0.26, 0.05, -0.12], { colour: PINK, glow: 0.8 })
    kit.at(0, 0.29, 0.08)
    for (const side of [-1, 1]) kit.sheet([side * 0.14, 0, 0.06], [side * 0.14, 0, -0.06], [side * 0.36, -0.08, -0.14], [side * 0.34, -0.08, -0.06], { colour: VIOLET, glow: 0.7 })
    for (const side of [-1, 1]) kit.at(0, 0, 0).box(side * 0.13, 0.4, 0.25, 0.04, 0.05, 0.05, DARK)
  },
  popup(kit) {
    kit.at(0, 0.16, 0, 0, -0.42)
    kit.box(0, 0, 0, 0.82, 0.62, 0.07, { colour: '#ecdcf6', glow: 0.9 }).box(0, 0.49, 0.01, 0.82, 0.14, 0.08, { colour: PINK, glow: 1 }).box(0.33, 0.51, 0.04, 0.09, 0.09, 0.04, { colour: '#ffffff', glow: 1 })
    for (const [row, wide] of [0.3, 0.2, 0.1].entries()) kit.box(-0.21, 0.16 + row * 0.08, 0.05, wide, 0.08, 0.03, { colour: '#ff9a1f', glow: 1 })
    kit.box(0.17, 0.33, 0.045, 0.3, 0.045, 0.02, DARK).box(0.14, 0.24, 0.045, 0.24, 0.045, 0.02, DARK).box(0.17, 0.08, 0.05, 0.24, 0.1, 0.03, { colour: CYAN, glow: 0.9 })
  },
  bust(kit) {
    kit.at(0, 0, 0).box(0, 0, 0, 0.62, 0.1, 0.62, STONE).box(0, 0.1, 0, 0.44, 0.3, 0.44, { colour: VIOLET }).box(0, 0.4, 0, 0.54, 0.06, 0.54, STONE)
    kit.drum(0, 0.46, 0, 0.27, 0.12, 0.2, 9, STONE).drum(0, 0.64, 0, 0.09, 0.09, 0.08, 7, STONE)
    kit.drum(0, 0.7, 0.01, 0.13, 0.17, 0.14, 9, STONE).drum(0, 0.84, 0, 0.17, 0.12, 0.15, 9, STONE)
    for (let curl = 0; curl < 7; curl += 1) kit.drum(Math.sin(curl * 0.9 + 0.6) * 0.14, 0.9, Math.cos(curl * 0.9 + 0.6) * -0.13, 0.06, 0.03, 0.1, 5, STONE)
    kit.box(0, 0.83, 0.16, 0.32, 0.075, 0.06, { colour: PINK, glow: 1 })
  },
  manager(kit) {
    kit.at(0, 0, 0)
    person(kit, 1.72, { colour: PINK }, { colour: VIOLET }, STONE, 0.1)
    kit.box(0, 0.62, 0.16, 0.06, 0.41, 0.02, { colour: GOLD, glow: 1 }).box(0, 0.54, 0.157, 0.22, 0.54, 0.005, { colour: MARBLE, glow: 0.5 })
    kit.box(0, 1.26, 0.15, 0.36, 0.08, 0.07, { colour: CYAN, glow: 1 })
    kit.drum(0, 1.38, -0.02, 0.19, 0.1, 0.11, 8, { colour: INK, glow: 0.3 })
    kit.box(0.37, 0.36, 0.15, 0.09, 0.26, 0.36, { colour: PEACH, glow: 0.3 })
  },
}
/** Where the hearts go: above the head. */
export const TALL: Record<BeastKind, number> = { cube: 0.98, cursor: 1.12, dolphin: 0.95, popup: 1.02, bust: 1.22, manager: 1.72 }
/** Who faces the way they go. The flat ones always face you, or there would be nothing to see. */
export const TURNS: Record<BeastKind, boolean> = { cube: true, cursor: false, dolphin: true, popup: false, bust: true, manager: true }

export function beastModel(kind: BeastKind): BufferGeometry {
  const kit = new Kit()
  MODELS[kind](kit)
  return kit.build()
}

/** You: a jacket, a cap on backwards and a pair of headphones. The brightest thing in the room. */
export function yourModel(): BufferGeometry {
  const kit = new Kit().at(0, 0, 0)
  person(kit, 1.12, { colour: PEACH, glow: 0.6 }, { colour: VIOLET, glow: 0.4 }, { colour: '#ffe2cf', glow: 0.55 })
  kit.drum(0, 0.85, 0, 0.125, 0.1, 0.1, 8, { colour: PINK, glow: 0.9 }).box(0, 0.86, -0.15, 0.18, 0.03, 0.12, { colour: PINK, glow: 0.9 })
  for (const side of [-1, 1]) kit.box(side * 0.125, 0.75, 0, 0.05, 0.13, 0.12, { colour: CYAN, glow: 1 })
  kit.box(0.1, 0.42, 0.115, 0.13, 0.1, 0.03, { colour: GOLD, glow: 1 })
  kit.box(-0.045, 0.79, 0.105, 0.03, 0.045, 0.02, DARK).box(0.045, 0.79, 0.105, 0.03, 0.045, 0.02, DARK)
  return kit.build()
}
