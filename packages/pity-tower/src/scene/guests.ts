import type { BufferGeometry } from 'three'
import type { GuestKind } from '../sim'
import { Kit, type Look } from './kit'
import { CYAN, GOLD, INK, MARBLE, MINT, PEACH, PINK, VIOLET } from './palette'

/** Everybody who can be sent, facing +z. Small shapes and loud colours: most of them are seen from above, forty at a time. */
const STONE: Look = { colour: MARBLE, marble: 1 }

/** Somebody with a head, in this jacket, with one foot forward. */
function person(kit: Kit, size: number, coat: Look, legs: Look, skin: Look, stride = 0.09): void {
  const s = size
  kit.box(-0.07 * s, 0, stride * s, 0.1 * s, 0.32 * s, 0.11 * s, legs).box(0.07 * s, 0, -stride * s, 0.1 * s, 0.32 * s, 0.11 * s, legs)
  kit.box(0, 0.31 * s, 0, 0.3 * s, 0.32 * s, 0.18 * s, coat)
  kit.box(-0.2 * s, 0.36 * s, -stride * 0.8 * s, 0.08 * s, 0.26 * s, 0.1 * s, coat).box(0.2 * s, 0.36 * s, stride * 0.8 * s, 0.08 * s, 0.26 * s, 0.1 * s, coat)
  kit.drum(0, 0.65 * s, 0, 0.085 * s, 0.1 * s, 0.17 * s, 7, skin)
}

const MODELS: Record<GuestKind, (kit: Kit) => void> = {
  skater(kit) {
    kit.at(0, 0, 0).box(0, 0.06, 0, 0.2, 0.035, 0.62, { colour: PINK, glow: 0.9 })
    for (const z of [-0.2, 0.2]) kit.box(0, 0, z, 0.18, 0.06, 0.07, { colour: GOLD, glow: 0.7 })
    kit.at(0, 0.09, 0, 0.9)
    person(kit, 0.86, { colour: PEACH, glow: 0.45 }, { colour: CYAN, glow: 0.3 }, STONE, 0.14)
    kit.drum(0, 0.69, 0, 0.1, 0.09, 0.05, 7, { colour: PINK, glow: 0.8 })
  },
  mannequin(kit) {
    kit.at(0, 0, 0)
    person(kit, 1.12, STONE, STONE, STONE)
    kit.box(0, 0.4, 0.105, 0.04, 0.26, 0.01, { colour: PINK, glow: 1 })
    kit.box(0, 0.82, 0.085, 0.2, 0.05, 0.05, { colour: CYAN, glow: 1 })
  },
  dolphin(kit) {
    const skin: Look = { colour: CYAN, glow: 0.35 }
    // Lying along its flight: a drum's own up is forward here.
    kit.at(0, 0, 0, 0, Math.PI / 2)
    kit.drum(0, -0.5, 0, 0.03, 0.12, 0.22, 8, skin).drum(0, -0.28, 0, 0.12, 0.19, 0.28, 8, skin).drum(0, 0, 0, 0.19, 0.17, 0.22, 8, skin).drum(0, 0.22, 0, 0.17, 0.08, 0.16, 8, skin).drum(0, 0.38, 0.02, 0.05, 0.03, 0.16, 6, { colour: PINK, glow: 0.6 })
    kit.at(0, 0.12, -0.02).sheet([0, 0, 0.12], [0, 0, -0.12], [0, 0.22, -0.2], [0, 0.2, -0.12], { colour: VIOLET, glow: 0.6 })
    kit.at(0, 0, -0.5).sheet([-0.02, 0, 0.06], [0.02, 0, 0.06], [0.26, 0.03, -0.14], [-0.26, 0.03, -0.14], { colour: PINK, glow: 0.7 })
    kit.at(0, -0.05, 0.08)
    for (const side of [-1, 1]) kit.sheet([side * 0.14, 0, 0.06], [side * 0.14, 0, -0.06], [side * 0.36, -0.08, -0.14], [side * 0.34, -0.08, -0.06], { colour: VIOLET, glow: 0.6 })
  },
  sax(kit) {
    kit.at(0, 0, 0)
    person(kit, 1.12, { colour: INK, glow: 0.2 }, { colour: MARBLE }, STONE)
    const gold: Look = { colour: GOLD, glow: 0.85 }
    kit.at(0, 0.7, 0.13, 0, 0.35).box(0, 0, 0, 0.05, 0.04, 0.12, gold)
    kit.at(0.02, 0.26, 0.22, 0, -0.25).drum(0, 0, 0, 0.055, 0.03, 0.46, 7, gold)
    kit.at(0.02, 0.24, 0.24, 0, 0.75).drum(0, 0, 0, 0.055, 0.13, 0.26, 8, gold)
    kit.at(0, 0.74, 0).box(0, 0, 0.085, 0.2, 0.05, 0.05, { colour: PINK, glow: 1 })
  },
  limo(kit) {
    kit.at(0, 0, 0).box(0, 0.1, 0, 0.5, 0.2, 1.3, { colour: VIOLET }).box(0, 0.3, -0.08, 0.42, 0.17, 0.86, { colour: PINK, windows: true })
    kit.box(0, 0.075, 0, 0.56, 0.03, 1.34, { colour: PINK, glow: 1 })
    for (const x of [-0.16, 0.16]) kit.box(x, 0.17, 0.65, 0.12, 0.07, 0.02, { colour: '#fff3d6', glow: 1 }).box(x, 0.17, -0.65, 0.12, 0.06, 0.02, { colour: '#ff3355', glow: 1 })
    for (const z of [-0.42, 0.42]) for (const x of [-0.25, 0.25]) kit.at(x + (x > 0 ? 0 : 0.04), 0.1, z, 0, 0, Math.PI / 2).drum(0, 0, 0, 0.1, 0.1, 0.06, 9, { colour: CYAN })
  },
  manager(kit) {
    kit.at(0, 0, 0)
    person(kit, 2, { colour: PINK }, { colour: VIOLET }, STONE, 0.1)
    kit.box(0, 0.72, 0.185, 0.07, 0.48, 0.02, { colour: GOLD, glow: 1 }).box(0, 0.62, 0.183, 0.26, 0.64, 0.005, { colour: MARBLE, glow: 0.5 })
    kit.box(0, 1.46, 0.17, 0.4, 0.09, 0.08, { colour: CYAN, glow: 1 })
    kit.drum(0, 1.6, -0.02, 0.22, 0.12, 0.12, 8, { colour: INK, glow: 0.3 })
    kit.box(0.42, 0.42, 0.18, 0.1, 0.3, 0.42, { colour: PEACH, glow: 0.3 }).box(0.42, 0.72, 0.18, 0.04, 0.06, 0.14, { colour: MINT, glow: 0.8 })
  },
}
/** How high off the ground they travel, and where their life is written. */
export const FLOATS: Record<GuestKind, number> = { skater: 0, mannequin: 0, dolphin: 1.15, sax: 0, limo: 0, manager: 0 }
export const TALL: Record<GuestKind, number> = { skater: 0.95, mannequin: 1.08, dolphin: 1.6, sax: 1.1, limo: 0.66, manager: 1.95 }

export function guestModel(kind: GuestKind): BufferGeometry {
  const kit = new Kit()
  MODELS[kind](kit)
  return kit.build()
}
