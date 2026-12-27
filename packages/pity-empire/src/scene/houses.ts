import type * as THREE from 'three'
import type { BuildingKind } from '../sim'
import { Kit, type Look } from './kit'
import { CYAN, GOLD, MINT, ORANGE, PALE, PINK, VIOLET } from './palette'

/**
 * What every building looks like, at every level, in cells: a mill is two wide
 * because it stands on two. Taller always means better, the owner's colour is
 * always on the roof or a flag, and each trade has a shape you can tell from
 * across the map with the names switched off.
 */
const flag: Look = { colour: PALE, team: 1, glow: 0.9 }
const trim: Look = { colour: PALE, team: 1 }

function banner(kit: Kit, x: number, y: number, z: number, high = 1.1): void {
  kit.drum(x, y, z, 0.03, 0.03, high, 4, { colour: PALE, glow: 0.7 })
  kit.sheet([x, y + high * 0.55, z], [x + 0.55, y + high * 0.62, z], [x + 0.5, y + high * 0.95, z], [x, y + high, z], flag)
}

type Plan = (kit: Kit, level: number) => void

const PLANS: Record<Exclude<BuildingKind, 'street'>, Plan> = {
  keep(kit, level) {
    const wall: Look = { colour: VIOLET, windows: true }
    kit.box(0, 0, 0, 2.9, 0.35, 2.9, trim)
    kit.box(0, 0.35, 0, 1.9, 1.1 + level * 0.4, 1.9, wall)
    const high = 1.45 + level * 0.4
    for (const [x, z] of [[-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05]]) {
      kit.drum(x, 0.35, z, 0.36, 0.3, high - 0.1, 6, { colour: PINK })
      kit.drum(x, high + 0.25, z, 0.42, 0, 0.75, 6, trim)
    }
    if (level > 1) {
      kit.box(0, high, 0, 1.2, 1, 1.2, wall)
      kit.drum(0, high + 1, 0, 0.72, 0, 0.8, 4, trim, Math.PI / 4)
    }
    if (level > 2) {
      kit.drum(0, high + 1.5, 0, 0.16, 0.05, 1.5, 6, { colour: CYAN, glow: 0.8 })
      kit.drum(0, high + 1.75, 0, 0.75, 0.75, 0.07, 14, { colour: CYAN, glow: 0.9 })
    }
    banner(kit, 0, level > 2 ? high + 2.7 : level > 1 ? high + 1.6 : high, 0, 1.2)
    kit.box(0, 0.35, 0.98, 0.6, 0.8, 0.06, { colour: GOLD, glow: 0.8 })
  },
  home(kit, level) {
    if (level === 1) {
      // Capsules: three little ones, sharing a yard.
      const pods: [number, number, string][] = [[-0.42, -0.36, PINK], [0.44, -0.3, CYAN], [0, 0.48, VIOLET]]
      for (const [x, z, colour] of pods) {
        kit.box(x, 0, z, 0.7, 0.42, 0.6, { colour, windows: true })
        kit.roof(x, 0.42, z, 0.76, 0.3, 0.68, { colour: PALE, team: 0.8 })
      }
    } else if (level === 2) {
      kit.box(-0.3, 0, 0, 0.95, 1.5, 1.4, { colour: PINK, windows: true })
      kit.box(0.5, 0, 0.1, 0.6, 1, 1.2, { colour: VIOLET, windows: true })
      kit.box(-0.3, 1.5, 0, 1.05, 0.1, 1.5, trim)
      kit.box(0.5, 1, 0.1, 0.7, 0.08, 1.3, trim)
      kit.box(-0.3, 1.6, -0.3, 0.3, 0.3, 0.3, { colour: CYAN, glow: 0.7 })
    } else {
      kit.box(0, 0, 0, 1.7, 0.4, 1.7, { colour: VIOLET, windows: true })
      kit.box(0, 0.4, 0, 1.15, 2, 1.15, { colour: PINK, windows: true })
      kit.box(0, 2.4, 0, 0.85, 1.1, 0.85, { colour: CYAN, windows: true })
      kit.box(0, 2.35, 0, 1.25, 0.08, 1.25, trim)
      kit.drum(0, 3.5, 0, 0.6, 0, 0.6, 4, trim, Math.PI / 4)
      kit.drum(0, 4, 0, 0.03, 0.03, 0.8, 4, { colour: PALE, glow: 1 })
    }
  },
  lumber(kit, level) {
    kit.box(-0.35, 0, -0.2, 0.95, 0.55 + level * 0.12, 1.1, { colour: ORANGE, windows: true })
    kit.roof(-0.35, 0.55 + level * 0.12, -0.2, 1.05, 0.4, 1.2, trim)
    // The saw, standing up in its slot.
    for (let index = 0; index < level; index += 1) kit.at(0.45, 0.42, -0.55 + index * 0.5, 0, 0, Math.PI / 2).drum(0, -0.03, 0, 0.38, 0.38, 0.06, 12, { colour: CYAN, glow: 0.55 })
    kit.at(0, 0, 0)
    for (let index = 0; index < 3; index += 1) kit.box(0.2, index === 2 ? 0.18 : 0, 0.66 + (index === 1 ? 0.2 : index === 2 ? 0.1 : 0), 1.1, 0.17, 0.17, { colour: '#ffb27a', glow: 0.35 })
  },
  quarry(kit, level) {
    kit.box(0, 0, 0, 1.8, 0.12, 1.8, { colour: '#c9d2ff' })
    kit.box(-0.5, 0.12, 0.45, 0.5, 0.4, 0.5, { colour: '#c9d2ff', glow: 0.25 })
    kit.box(0.15, 0.12, 0.55, 0.4, 0.3, 0.4, { colour: '#c9d2ff', glow: 0.25 })
    if (level > 1) kit.box(-0.45, 0.52, 0.45, 0.36, 0.3, 0.36, { colour: '#c9d2ff', glow: 0.25 })
    // A crane with a very long arm.
    const high = 1.2 + level * 0.3
    kit.box(0.4, 0.12, -0.45, 0.22, high, 0.22, { colour: VIOLET })
    kit.box(-0.1, high + 0.05, -0.45, 1.5, 0.12, 0.14, trim)
    kit.box(-0.7, high - 0.6, -0.45, 0.03, 0.65, 0.03, { colour: PALE, glow: 0.8 })
    kit.box(-0.7, high - 0.8, -0.45, 0.22, 0.2, 0.22, { colour: CYAN, glow: 0.6 })
  },
  mine: (kit, level) => shaft(kit, level, '#5cf0e0'),
  goldmine: (kit, level) => shaft(kit, level, GOLD),
  depot(kit, level) {
    const high = 0.6 + level * 0.22
    kit.box(0, 0, 0, 1.75, high, 1.6, { colour: CYAN })
    kit.roof(0, high, 0, 1.85, 0.35, 1.7, trim)
    kit.box(0, 0, 0.82, 0.8, high * 0.8, 0.05, { colour: ORANGE, glow: 0.55 })
    const crates: [number, number][] = [[-0.62, 0.9], [0.66, 0.92], [0.62, -0.92]]
    crates.slice(0, level).forEach(([x, z]) => kit.box(x, 0, z, 0.24, 0.24, 0.24, { colour: '#ffb27a', glow: 0.3 }))
  },
  granary(kit, level) {
    for (let index = 0; index < 1 + level; index += 1) {
      const [x, z] = [[-0.45, -0.4], [0.45, -0.4], [-0.45, 0.45], [0.45, 0.45]][index]
      kit.drum(x, 0, z, 0.38, 0.38, 0.85 + level * 0.15, 10, { colour: '#ffe58a' })
      kit.drum(x, 0.85 + level * 0.15, z, 0.42, 0.06, 0.32, 10, trim)
    }
    kit.box(0, 0, 0, 0.3, 0.7, 0.3, { colour: PINK, glow: 0.4 })
  },
  farm(kit, level) {
    kit.box(0, 0, 0, 1.85, 0.08, 1.85, { colour: MINT })
    for (let row = 0; row < 4; row += 1) kit.box(-0.3, 0.08, -0.66 + row * 0.44, 1.05, 0.1 + level * 0.07, 0.2, { colour: row % 2 ? '#ffe58a' : MINT, glow: 0.5 })
    kit.box(0.62, 0.08, -0.4, 0.5, 0.5, 0.7, { colour: PINK, windows: true })
    kit.roof(0.62, 0.58, -0.4, 0.56, 0.3, 0.8, trim)
    if (level > 1) kit.drum(0.62, 0.08, 0.5, 0.24, 0.24, 0.9, 8, { colour: PALE })
    if (level > 2) kit.box(-0.3, 0.75, 0, 1.2, 0.05, 1.8, { colour: PINK, glow: 0.35 })
  },
  mill(kit, level) {
    const high = 1.1 + level * 0.25
    kit.drum(0, 0, 0, 0.62, 0.4, high, 8, { colour: VIOLET, windows: true })
    kit.drum(0, high, 0, 0.48, 0, 0.45, 8, trim)
    // The sails do not turn: every mill of a level is one drawing.
    for (let arm = 0; arm < 4; arm += 1) {
      const a = (arm * Math.PI) / 2 + 0.4
      const [cx, cy] = [Math.cos(a), Math.sin(a)]
      const [nx, ny] = [-cy * 0.14, cx * 0.14]
      const y = high - 0.05
      kit.sheet([0, y, 0.55], [cx * 0.95, y + cy * 0.95, 0.55], [cx * 0.95 + nx, y + cy * 0.95 + ny, 0.55], [nx, y + ny, 0.55], { colour: CYAN, glow: 0.7 })
    }
  },
  diner(kit, level) {
    kit.box(0, 0, 0, 1.7, 0.6, 1.2, { colour: PINK, windows: true })
    kit.box(0, 0.6, 0, 1.85, 0.1, 1.35, trim)
    if (level > 1) kit.box(-0.2, 0.7, -0.1, 1.2, 0.5, 0.9, { colour: VIOLET, windows: true })
    const y = level > 1 ? 1.2 : 0.7
    // A sign is most of a restaurant: a plate, and a fork beside it.
    kit.at(0.4, y + 0.45, 0.5, 0, Math.PI / 2).drum(0, 0, 0, 0.36, 0.36, 0.06, 16, { colour: GOLD, glow: 0.9 })
    kit.at(0, 0, 0)
    kit.box(-0.2, y, 0.5, 0.06, 0.85, 0.06, { colour: CYAN, glow: 0.9 })
    for (const x of [-0.32, -0.2, -0.08]) kit.box(x, y + 0.7, 0.5, 0.05, 0.28, 0.05, { colour: CYAN, glow: 0.9 })
    for (const x of [-0.5, 0, 0.5]) if (level > 2 || x === 0) kit.drum(x, 0, 0.85, 0.16, 0.16, 0.2, 8, { colour: PALE, glow: 0.3 })
  },
  brewery(kit, level) {
    kit.box(-0.35, 0, 0, 0.9, 0.75, 1.5, { colour: ORANGE, windows: true })
    kit.roof(-0.35, 0.75, 0, 1, 0.35, 1.6, trim)
    for (let index = 0; index < Math.min(3, level + 1); index += 1) {
      const z = -0.55 + index * 0.55
      kit.drum(0.52, 0, z, 0.25, 0.25, 0.75, 10, { colour: GOLD, glow: 0.3 })
      kit.drum(0.52, 0.75, z, 0.27, 0.2, 0.14, 10, { colour: PALE, glow: 0.85 })
    }
    kit.drum(-0.6, 0.9, -0.5, 0.1, 0.1, 0.8, 6, { colour: PINK })
  },
  club(kit, level) {
    kit.box(0, 0, 0, 1.6, 0.8, 1.4, { colour: VIOLET })
    kit.box(0, 0.8, 0, 1.7, 0.08, 1.5, trim)
    kit.drum(0, 0.88, 0, 0.55, 0.4, 0.2, 10, { colour: PINK, glow: 0.5 })
    kit.drum(0, 1.08, 0, 0.4, 0.05, 0.36, 10, { colour: CYAN, glow: 0.6 })
    for (let index = 0; index < 5; index += 1) kit.box(-0.6 + index * 0.3, 0.12, 0.72, 0.16, 0.18 + ((index * 7) % 5) * 0.1, 0.05, { colour: index % 2 ? PINK : CYAN, glow: 1 })
    if (level > 1) for (const x of [-0.7, 0.7]) kit.drum(x, 0.88, -0.5, 0.06, 0.02, 1.1, 4, { colour: MINT, glow: 1 })
    if (level > 2) kit.drum(0, 1.5, 0, 0.9, 0.9, 0.06, 16, { colour: GOLD, glow: 1 })
  },
  barracks(kit, level) {
    kit.box(0, 0, -0.25, 1.8, 0.75 + level * 0.15, 1.1, { colour: '#ff5a6e', windows: true })
    for (let index = 0; index < 5; index += 1) kit.box(-0.76 + index * 0.38, 0.75 + level * 0.15, -0.25, 0.2, 0.2, 1.1, trim)
    kit.box(0, 0, 0.6, 1.8, 0.1, 0.6, { colour: '#ff5a6e' })
    for (let index = 0; index < level; index += 1) kit.drum(-0.55 + index * 0.55, 0.1, 0.65, 0.06, 0.06, 0.5, 5, { colour: GOLD, glow: 0.7 })
    banner(kit, 0.75, 0.9 + level * 0.15, -0.6)
  },
  yard(kit, level) {
    kit.drum(0, 0, 0, 1.4, 1.4, 0.12, 8, trim, Math.PI / 8)
    kit.drum(0, 0.12, 0, 0.95, 0.95, 0.04, 16, { colour: CYAN, glow: 0.6 })
    for (const x of [-1.1, 1.1]) {
      kit.box(x, 0, 0, 0.28, 1.6 + level * 0.35, 0.5, { colour: VIOLET, windows: true })
      kit.box(x * 0.75, 1.4 + level * 0.35, 0, 0.6, 0.12, 0.2, { colour: PINK, glow: 0.5 })
    }
    // Something on the slip, never quite finished.
    kit.at(0, 0.35, 0).box(0, 0, 0, 0.34, 0.24, 1.1 + level * 0.2, { colour: PALE }).box(0, 0.05, -0.35, 1, 0.07, 0.35, { colour: CYAN }).at(0, 0, 0)
    kit.box(0, 0, -1.2, 0.9, 0.7, 0.45, { colour: ORANGE, windows: true })
  },
  wall(kit, level) {
    const high = 0.55 + level * 0.18
    kit.box(0, 0, 0, 1, high, 1, { colour: VIOLET, team: 0.35 })
    for (const [x, z] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]]) kit.box(x, high, z, 0.3, 0.2, 0.3, { colour: PINK, team: 0.35 })
  },
  gate(kit) {
    kit.box(-0.4, 0, 0, 0.2, 1.1, 1, trim)
    kit.box(0.4, 0, 0, 0.2, 1.1, 1, trim)
    kit.box(0, 0.95, 0, 1, 0.2, 1, trim)
    kit.box(0, 0.05, 0, 0.6, 0.85, 0.06, { colour: MINT, glow: 0.55 })
    kit.box(0, 0.05, 0, 0.06, 0.85, 0.6, { colour: MINT, glow: 0.55 })
  },
  tower(kit, level) {
    const high = 1.3 + level * 0.35
    kit.drum(0, 0, 0, 0.46, 0.32, high, 6, { colour: PINK })
    kit.drum(0, high, 0, 0.46, 0.46, 0.18, 6, trim)
    kit.drum(0, high + 0.18, 0, 0.16, 0.1, 0.28 + level * 0.08, 6, { colour: CYAN, glow: 1 })
  },
  cannon(kit, level) {
    kit.drum(0, 0, 0, 0.9, 0.75, 0.35, 8, trim)
    kit.box(0, 0.35, 0, 0.8, 0.45, 0.8, { colour: VIOLET })
    kit.at(0, 0.65, 0, 0.5, 0.5)
    for (const x of level > 1 ? [-0.18, 0.18] : [0]) {
      kit.drum(x, 0, 0, 0.17, 0.12, 1.3 + level * 0.15, 8, { colour: PALE })
      kit.drum(x, 1.2 + level * 0.15, 0, 0.17, 0.17, 0.14, 8, { colour: ORANGE, glow: 1 })
    }
    kit.at(0, 0, 0)
  },
}

function shaft(kit: Kit, level: number, colour: string): void {
  kit.box(0, 0, 0, 1.8, 0.1, 1.8, { colour })
  const high = 1.3 + level * 0.25
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) kit.box(x, 0.1, z, 0.1, high, 0.1, trim)
  kit.box(0, high, 0, 1.15, 0.12, 1.15, trim)
  kit.at(0, high + 0.35, 0, 0, 0, Math.PI / 2).drum(0, -0.05, 0, 0.34, 0.34, 0.1, 12, { colour, glow: 0.7 }).at(0, 0, 0)
  kit.drum(0, 0.1, 0, 0.3, 0.05, high * 0.8, 6, { colour, glow: 0.35 })
  for (let index = 0; index < level; index += 1) kit.drum(0.72, 0.1, -0.5 + index * 0.45, 0.16, 0.04, 0.26, 5, { colour, glow: 0.8 })
}

export type Drawn = Exclude<BuildingKind, 'street'>
export const DRAWN = Object.keys(PLANS) as Drawn[]

export function houseModel(kind: Drawn, level: number): THREE.BufferGeometry {
  const kit = new Kit()
  PLANS[kind](kit, level)
  return kit.build()
}
