import type * as THREE from 'three'
import type { ShipKind, TroopKind } from '../sim'
import { Kit, type Look } from './kit'
import { CYAN, GOLD, ORANGE, PALE, PINK, VIOLET } from './palette'

/** Everybody who moves, looking along +z. The owner's colour is most of them, because in a fight that is the only question. */
const team: Look = { colour: PALE, team: 1, glow: 0.35 }
const bright: Look = { colour: PALE, team: 1, glow: 1 }
const steel: Look = { colour: '#8f9bd6' }

const TROOP_PLANS: Record<TroopKind, (kit: Kit) => void> = {
  trooper(kit) {
    kit.box(0, 0.12, 0, 0.24, 0.28, 0.16, team).box(-0.07, 0, 0, 0.08, 0.13, 0.1, steel).box(0.07, 0, 0, 0.08, 0.13, 0.1, steel)
    kit.box(0, 0.41, 0, 0.15, 0.14, 0.15, { colour: PALE, glow: 0.8 }).box(0.14, 0.24, 0.14, 0.05, 0.06, 0.32, { colour: CYAN, glow: 0.9 })
  },
  blade(kit) {
    kit.box(0, 0.12, 0, 0.3, 0.32, 0.2, team).box(-0.08, 0, 0, 0.1, 0.13, 0.12, steel).box(0.08, 0, 0, 0.1, 0.13, 0.12, steel)
    kit.drum(0, 0.45, 0, 0.11, 0, 0.24, 4, bright)
    kit.box(-0.2, 0.14, 0.06, 0.06, 0.3, 0.22, bright)
    kit.at(0.2, 0.3, 0.1, 0, 0.9).box(0, 0, 0, 0.04, 0.62, 0.07, { colour: PINK, glow: 1 }).at(0, 0, 0)
  },
  sniper(kit) {
    kit.box(0, 0.12, 0, 0.18, 0.34, 0.14, team).box(0, 0, 0, 0.16, 0.13, 0.1, steel)
    kit.drum(0, 0.46, 0, 0.12, 0.02, 0.2, 5, { colour: VIOLET, team: 0.5, glow: 0.5 })
    kit.box(0.1, 0.32, 0.2, 0.04, 0.05, 0.75, { colour: ORANGE, glow: 1 })
  },
  walker(kit) {
    for (const x of [-0.3, 0.3]) kit.box(x, 0, 0.05, 0.16, 0.12, 0.42, steel).box(x, 0.1, 0, 0.1, 0.5, 0.14, steel)
    kit.box(0, 0.55, 0, 0.62, 0.42, 0.6, team)
    kit.box(0, 0.68, 0.31, 0.4, 0.12, 0.04, { colour: GOLD, glow: 1 })
    for (const x of [-0.38, 0.38]) kit.at(x, 0.8, 0.15, 0, Math.PI / 2).drum(0, 0, 0, 0.1, 0.08, 0.6, 6, bright)
    kit.at(0, 0, 0).box(0, 0.97, -0.1, 0.3, 0.16, 0.3, steel)
  },
}

const SHIP_PLANS: Record<ShipKind, (kit: Kit) => void> = {
  fighter(kit) {
    kit.at(0, 0, 0, 0, Math.PI / 2).drum(0, -0.5, 0, 0.16, 0.02, 1.2, 5, team).at(0, 0, 0)
    kit.sheet([-0.1, 0, 0.1], [-0.75, 0, -0.5], [-0.75, 0.02, -0.65], [-0.1, 0.02, -0.4], team)
    kit.sheet([0.1, 0, 0.1], [0.75, 0, -0.5], [0.75, 0.02, -0.65], [0.1, 0.02, -0.4], team)
    kit.box(0, -0.08, -0.56, 0.16, 0.16, 0.1, { colour: PINK, glow: 1 })
  },
  frigate(kit) {
    kit.box(0, -0.2, 0, 0.55, 0.4, 2, team).box(0, 0.2, -0.45, 0.35, 0.28, 0.6, { colour: PALE, windows: true })
    kit.box(0, -0.12, 1.2, 0.3, 0.24, 0.5, steel)
    for (const x of [-0.5, 0.5]) kit.box(x, -0.1, -0.3, 0.32, 0.22, 1.1, steel).box(x, -0.08, -0.9, 0.24, 0.18, 0.1, { colour: ORANGE, glow: 1 })
    kit.box(0, 0.22, 0.45, 0.14, 0.12, 0.7, bright)
  },
  cruiser(kit) {
    kit.box(0, -0.35, -0.2, 1.1, 0.7, 3.2, team).box(0, -0.25, 1.75, 0.7, 0.5, 0.9, steel).box(0, 0.35, -0.9, 0.8, 0.5, 1, { colour: VIOLET, windows: true }).box(0, 0.85, -1, 0.4, 0.4, 0.4, { colour: PALE, windows: true })
    for (const x of [-0.9, 0.9]) kit.box(x, -0.3, -0.5, 0.55, 0.5, 2, steel).box(x, -0.22, -1.55, 0.42, 0.36, 0.12, { colour: PINK, glow: 1 })
    for (const z of [0.1, 0.8]) kit.drum(0, 0.35, z, 0.26, 0.2, 0.2, 6, bright).box(0, 0.42, z + 0.4, 0.1, 0.1, 0.6, { colour: CYAN, glow: 1 })
  },
  dropship(kit) {
    kit.box(0, -0.3, 0, 1, 0.6, 1.4, team).box(0, -0.2, 0.85, 0.7, 0.4, 0.35, { colour: GOLD, glow: 0.4 })
    for (const [x, z] of [[-0.68, 0.45], [0.68, 0.45], [-0.68, -0.45], [0.68, -0.45]]) kit.drum(x, -0.32, z, 0.24, 0.24, 0.3, 8, steel).drum(x, -0.4, z, 0.18, 0.18, 0.08, 8, { colour: CYAN, glow: 1 })
    kit.box(0, 0.3, -0.2, 0.5, 0.12, 0.6, bright)
  },
  miner(kit) {
    kit.box(0, -0.22, -0.2, 0.7, 0.45, 1, team).box(0, 0.23, -0.35, 0.5, 0.35, 0.6, { colour: ORANGE, glow: 0.35 })
    kit.at(0, 0, 0.3, 0, Math.PI / 2).drum(0, 0, 0, 0.26, 0.02, 0.75, 8, { colour: GOLD, glow: 0.8 }).at(0, 0, 0)
    for (const x of [-0.42, 0.42]) kit.box(x, -0.2, -0.5, 0.14, 0.2, 0.5, steel)
  },
}

/** Somebody with a job, seen from high up. */
export function citizenModel(): THREE.BufferGeometry {
  return new Kit().box(0, 0.06, 0, 0.13, 0.2, 0.1, { colour: PALE, team: 1, glow: 0.7 }).box(0, 0.27, 0, 0.1, 0.1, 0.1, { colour: PALE, glow: 0.9 }).build()
}

function drawn(plan: (kit: Kit) => void): THREE.BufferGeometry {
  const kit = new Kit()
  plan(kit)
  return kit.build()
}
export const troopModel = (kind: TroopKind) => drawn(TROOP_PLANS[kind])
export const shipModel = (kind: ShipKind) => drawn(SHIP_PLANS[kind])

/** What grows and lies about: a palm, and the three things worth digging up. */
export function palmModel(): THREE.BufferGeometry {
  const kit = new Kit()
  kit.at(0, 0, 0, 0, 0, 0.09).drum(0, 0, 0, 0.07, 0.045, 1.15, 5, { colour: '#a03cff', glow: 0.35 }).at(0, 0, 0)
  for (let leaf = 0; leaf < 6; leaf += 1) {
    const a = (leaf / 6) * Math.PI * 2 + 0.3
    const [x, z] = [Math.cos(a), Math.sin(a)]
    const look: Look = { colour: leaf % 2 ? '#ff4fb0' : '#1fe0c0', glow: 0.35 }
    const o = -0.1
    kit.sheet([o - z * 0.05, 1.14, x * 0.05], [o + x * 0.36 - z * 0.11, 1.3, z * 0.36 + x * 0.11], [o + x * 0.36 + z * 0.11, 1.3, z * 0.36 - x * 0.11], [o + z * 0.05, 1.14, -x * 0.05], look)
    kit.sheet([o + x * 0.36 - z * 0.11, 1.3, z * 0.36 + x * 0.11], [o + x * 0.72, 1.02, z * 0.72], [o + x * 0.72, 1.01, z * 0.72], [o + x * 0.36 + z * 0.11, 1.3, z * 0.36 - x * 0.11], look)
  }
  return kit.build()
}
export function crystalModel(colour: string): THREE.BufferGeometry {
  const look: Look = { colour, glow: 0.35 }
  return new Kit()
    .at(-0.12, 0, 0.05, 0, 0.1, 0.18).drum(0, 0, 0, 0.17, 0.02, 0.62, 5, look)
    .at(0.18, 0, -0.08, 0.7, -0.15, -0.3).drum(0, 0, 0, 0.12, 0.02, 0.42, 5, look)
    .at(0.05, 0, 0.24, 1.4, 0.35, 0).drum(0, 0, 0, 0.09, 0.02, 0.3, 5, look)
    .build()
}
export function asteroidModel(colour: string): THREE.BufferGeometry {
  const kit = new Kit()
  kit.drum(0, 0, 0, 1.1, 0.55, 0.7, 7, { colour: '#8a7bd0' }).at(0, 0, 0, 0.4, Math.PI).drum(0, 0, 0, 1.1, 0.45, 0.85, 7, { colour: '#8a7bd0' })
  for (let index = 0; index < 5; index += 1) kit.at(Math.sin(index * 1.3) * 0.75, 0.25, Math.cos(index * 1.3) * 0.75, index, 0.7, 0.3).drum(0, 0, 0, 0.17, 0.02, 0.6, 5, { colour, glow: 0.9 })
  return kit.build()
}
