import type { BufferGeometry } from 'three'
import type { TowerKind } from '../sim'
import { Kit, type Look } from './kit'
import { CYAN, GOLD, INK, MARBLE, MINT, PEACH, PINK, VIOLET } from './palette'

/**
 * The five things a builder can put down, each in three sizes.
 *
 * A level is something you can count from across the room: a second palm, a
 * third boombox on the pile, a taller column. Everything stands on the same
 * marble plinth, whose rim wears the level's colour.
 */
const STONE: Look = { colour: MARBLE, marble: 1 }
const RIM: Look = { colour: CYAN, team: 1, glow: 0.9 }
const DARK: Look = { colour: VIOLET }

function plinth(kit: Kit): Kit {
  return kit.at(0, 0, 0).box(0, 0, 0, 0.86, 0.1, 0.86, STONE).box(0, 0.1, 0, 0.78, 0.035, 0.78, RIM).box(0, 0.135, 0, 0.7, 0.05, 0.7, STONE)
}

function palm(kit: Kit, x: number, z: number, high: number, lean: number, about: number): void {
  const parts = 5
  for (let index = 0; index < parts; index += 1) {
    const share = index / parts
    const bend = lean * share * share
    kit.at(x + Math.sin(about) * bend, 0.18 + high * share, z + Math.cos(about) * bend, about, lean * 0.5 * share)
    kit.drum(0, 0, 0, 0.075 - share * 0.025, 0.06 - share * 0.02, high / parts + 0.02, 6, { colour: index % 2 ? PINK : VIOLET })
  }
  const [tx, tz] = [x + Math.sin(about) * lean, z + Math.cos(about) * lean]
  for (let leaf = 0; leaf < 7; leaf += 1) {
    const look: Look = { colour: leaf % 2 ? MINT : CYAN, glow: 0.35 }
    kit.at(tx, 0.18 + high, tz, about + (leaf / 7) * Math.PI * 2)
    kit.sheet([-0.02, 0, 0], [0.02, 0, 0], [0.09, 0.13, 0.24], [-0.09, 0.13, 0.24], look)
    kit.sheet([-0.09, 0.13, 0.24], [0.09, 0.13, 0.24], [0.01, -0.06, 0.52], [-0.01, -0.06, 0.52], look)
  }
  kit.at(tx, 0.18 + high, tz)
  for (const [cx, cz] of [[0.07, 0.03], [-0.05, 0.07], [0, -0.08]]) kit.drum(cx, -0.09, cz, 0.05, 0.03, 0.08, 6, { colour: GOLD, glow: 0.6 })
}

function cup(kit: Kit, x: number, z: number, size: number): void {
  kit.at(x, 0.185, z)
  const bands = [CYAN, MARBLE, PINK, MARBLE]
  bands.forEach((colour, index) => kit.drum(0, index * 0.13 * size, 0, (0.19 + index * 0.025) * size, (0.215 + index * 0.025) * size, 0.13 * size, 10, { colour, glow: 0.3, marble: colour === MARBLE ? 0.6 : 0 }))
  const top = bands.length * 0.13 * size
  kit.drum(0, top, 0, 0.31 * size, 0.24 * size, 0.1 * size, 10, { colour: CYAN, glow: 0.7 })
  kit.drum(0, top + 0.1 * size, 0, 0.24 * size, 0.08 * size, 0.15 * size, 10, { colour: '#c4f6ff', glow: 0.8 })
  kit.at(x + 0.06 * size, 0.185 + top, z, 0, 0, -0.3).drum(0, 0, 0, 0.032 * size, 0.032 * size, 0.55 * size, 6, { colour: PINK, glow: 0.9 })
}

function boombox(kit: Kit, y: number, turn: number, size: number, colour: string): void {
  kit.at(0, y, 0, turn).box(0, 0, 0, 0.8 * size, 0.4 * size, 0.28 * size, { colour })
  kit.box(0, 0.13 * size, 0.142 * size, 0.18 * size, 0.12 * size, 0.012, { colour: GOLD, glow: 0.8 })
  kit.box(0, 0.3 * size, 0.142 * size, 0.6 * size, 0.045 * size, 0.012, { colour: MINT, glow: 0.7 })
  for (const side of [-1, 1]) {
    const c = Math.cos(turn)
    const s = Math.sin(turn)
    const [lx, lz] = [side * 0.25 * size, 0.14 * size]
    kit.at(lx * c + lz * s, y + 0.18 * size, -lx * s + lz * c, turn, Math.PI / 2)
    kit.drum(0, 0, 0, 0.13 * size, 0.12 * size, 0.03, 12, { colour: PINK, glow: 0.5 }).drum(0, 0.03, 0, 0.07 * size, 0.04 * size, 0.02, 10, { colour: CYAN, glow: 0.9 })
  }
}

function telly(kit: Kit, x: number, y: number, z: number, turn: number, size: number, glow: string): void {
  kit.at(x, y, z, turn).box(0, 0, 0, 0.56 * size, 0.44 * size, 0.4 * size, DARK)
  kit.box(-0.04 * size, 0.07 * size, 0.2 * size, 0.38 * size, 0.3 * size, 0.02, { colour: glow, glow: 0.95 })
  kit.box(0.2 * size, 0.12 * size, 0.2 * size, 0.06 * size, 0.2 * size, 0.02, { colour: PEACH, glow: 0.6 })
}

function head(kit: Kit, y: number, size: number): void {
  const s = size
  kit.at(0, y, 0)
  kit.drum(0, 0, 0, 0.26 * s, 0.17 * s, 0.13 * s, 8, STONE).drum(0, 0.1 * s, 0, 0.1 * s, 0.09 * s, 0.14 * s, 8, STONE)
  // Jaw, skull, and curls in three rings.
  kit.drum(0, 0.2 * s, 0.015 * s, 0.1 * s, 0.17 * s, 0.13 * s, 8, STONE).drum(0, 0.33 * s, 0, 0.17 * s, 0.165 * s, 0.16 * s, 8, STONE)
  kit.drum(0, 0.44 * s, -0.02 * s, 0.2 * s, 0.17 * s, 0.09 * s, 9, STONE, 0.2).drum(0, 0.52 * s, -0.02 * s, 0.16 * s, 0.07 * s, 0.07 * s, 8, STONE)
  kit.box(0, 0.3 * s, 0.165 * s, 0.045 * s, 0.09 * s, 0.05 * s, STONE)
  // The glasses are where the lasers live.
  kit.box(0, 0.365 * s, 0.158 * s, 0.33 * s, 0.075 * s, 0.045 * s, { colour: PINK, glow: 1 })
}

const BUILDERS: Record<TowerKind, (kit: Kit, level: number) => void> = {
  palm(kit, level) {
    palm(kit, 0, 0.05, 0.95 + level * 0.1, 0.16, 0.6)
    if (level > 1) palm(kit, 0.2, -0.16, 0.7, 0.18, 2.2)
    if (level > 2) palm(kit, -0.22, -0.1, 0.82, 0.18, 4)
  },
  slush(kit, level) {
    cup(kit, 0, level > 1 ? 0.06 : 0, 0.95 + level * 0.12)
    if (level > 1) cup(kit, 0.24, -0.2, 0.62)
    if (level > 2) cup(kit, -0.24, -0.2, 0.62)
  },
  boombox(kit, level) {
    boombox(kit, 0.185, 0.15, 1, VIOLET)
    if (level > 1) boombox(kit, 0.59, -0.22, 0.88, PINK)
    if (level > 2) boombox(kit, 0.945, 0.2, 0.74, CYAN)
    const top = [0.585, 0.945, 1.24][level - 1]
    kit.at(0, top, 0, 0.1).box(-0.2, 0, 0, 0.03, 0.1, 0.03, DARK).box(0.2, 0, 0, 0.03, 0.1, 0.03, DARK).box(0, 0.09, 0, 0.43, 0.03, 0.03, { colour: MARBLE, glow: 0.4 })
  },
  crt(kit, level) {
    const base = 0.185
    telly(kit, level > 1 ? -0.16 : 0, base, 0.02, 0.12, 1.05, CYAN)
    if (level > 1) telly(kit, 0.24, base, -0.06, -0.3, 0.72, PINK)
    if (level > 2) telly(kit, -0.05, base + 0.46, -0.02, 0.35, 0.8, GOLD)
    const top = base + (level > 2 ? 0.81 : 0.46)
    const x = level > 1 ? -0.1 : 0
    kit.at(x, top, 0, 0, 0, 0.5).drum(0, 0, 0, 0.014, 0.01, 0.42, 4, { colour: MINT, glow: 0.9 })
    kit.at(x, top, 0, 0, 0, -0.5).drum(0, 0, 0, 0.014, 0.01, 0.42, 4, { colour: MINT, glow: 0.9 })
  },
  bust(kit, level) {
    const high = 0.28 + level * 0.2
    kit.at(0, 0.185, 0).drum(0, 0, 0, 0.24, 0.24, 0.07, 10, STONE).drum(0, 0.07, 0, 0.17, 0.155, high, 10, STONE).drum(0, high + 0.07, 0, 0.18, 0.27, 0.08, 10, STONE)
    kit.drum(0, high * 0.5, 0, 0.185, 0.185, 0.03, 10, RIM)
    head(kit, 0.185 + high + 0.15, 1.12 + level * 0.12)
  },
}
/** How high above the ground each one shoots from, by level. */
export const MUZZLE: Record<TowerKind, [number, number, number]> = { palm: [1.25, 1.35, 1.45], slush: [0.8, 0.9, 1], boombox: [0.4, 0.6, 0.8], crt: [0.95, 0.95, 1.35], bust: [1.25, 1.5, 1.75] }

export function towerModel(kind: TowerKind, level: number): BufferGeometry {
  const kit = plinth(new Kit())
  BUILDERS[kind](kit, level)
  return kit.build()
}

/** The one being defended, a floor at a time, so that its lights can go out from the top. */
export const FLOORS = 10
export const FLOOR_HIGH = 0.31
export function floorModel(): BufferGeometry {
  return new Kit().box(0, 0, 0, 1.02, FLOOR_HIGH * 0.86, 1.02, { colour: PINK, team: 1, windows: true }).box(0, FLOOR_HIGH * 0.86, 0, 1.16, FLOOR_HIGH * 0.14, 1.16, { colour: MARBLE, marble: 0.8 }).build()
}
export function footModel(): BufferGeometry {
  const kit = new Kit().box(0, 0, 0, 1.5, 0.12, 2.6, STONE).box(0, 0.12, 0, 1.3, 0.05, 1.3, { colour: PINK, glow: 0.9 })
  for (const z of [-1, 1]) kit.at(0, 0.12, z).drum(0, 0, 0, 0.14, 0.14, 0.06, 8, STONE).drum(0, 0.06, 0, 0.1, 0.09, 1, 8, STONE).drum(0, 1.06, 0, 0.1, 0.16, 0.08, 8, STONE)
  return kit.build()
}
export function crownModel(): BufferGeometry {
  const kit = new Kit().box(0, 0, 0, 0.8, 0.16, 0.8, STONE)
  kit.at(0, 0.16, 0).drum(0, 0, 0, 0.42, 0, 0.62, 4, { colour: PINK, team: 1 }, Math.PI / 4)
  kit.at(0, 0.7, 0).drum(0, 0, 0, 0.02, 0.01, 0.55, 4, { colour: GOLD, glow: 1 })
  return kit.build()
}
export function gateModel(): BufferGeometry {
  const kit = new Kit()
  for (const z of [-0.56, 0.56]) kit.at(0, 0, z).box(0, 0, 0, 0.3, 0.1, 0.3, STONE).drum(0, 0.1, 0, 0.11, 0.095, 1.25, 8, STONE).drum(0, 1.35, 0, 0.1, 0.18, 0.1, 8, STONE)
  kit.at(0, 1.45, 0).box(0, 0, 0, 0.34, 0.14, 1.5, STONE).box(0.18, 0.02, 0, 0.02, 0.1, 1.3, { colour: PINK, team: 1, glow: 1 }).box(-0.18, 0.02, 0, 0.02, 0.1, 1.3, { colour: PINK, team: 1, glow: 1 })
  kit.at(0, 1.59, 0, Math.PI / 2).roof(0, 0, 0, 1.6, 0.16, 0.4, { colour: INK, team: 0.8 })
  return kit.build()
}
