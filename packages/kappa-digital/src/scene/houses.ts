import * as THREE from 'three'
import { HOUSE, HOUSES, VENDOR } from '../village'
import { kioskParts } from './club-view'
import { Kit, type Look } from './kit'

/** Houses that were designed by somebody who only had round things and a very large box of pastels. */
const NEIGHBOURS = [
  { wall: '#8fe8f5', roof: '#ffe9f7', trim: '#ff71ce' },
  { wall: '#c5a2ff', roof: '#e9fff8', trim: '#fffb96' },
  { wall: '#ffc59a', roof: '#fff4e0', trim: '#b967ff' },
]
const DARK: Look = { colour: '#2a1458', edge: 0 }
export interface Paintwork {
  wall: string
  roof: string
  trim: string
}

/** One floor: four walls and a slab on top with light under its edge. */
export function storey(kit: Kit, y: number, w: number, h: number, d: number, { wall, roof, trim }: Paintwork): void {
  kit.box(0, y, 0, w - 0.3, h - 0.35, d - 0.3, { colour: wall, edge: 0.35 })
  kit.box(0, y + h - 0.35, 0, w, 0.35, d, { colour: roof, edge: 0.6 })
  kit.box(0, y + h - 0.42, 0, w - 0.1, 0.07, d - 0.1, { colour: trim, glow: 1, edge: 0 })
}
/** Every roof has something on it that is no use at all: a pyramid, a dome, steps or a ring. */
export function topper(kit: Kit, which: number, x: number, y: number, z: number, { wall, roof, trim }: Paintwork): void {
  const [atX, atZ] = [x + 1.1, z - 0.2]
  if (which === 0) kit.drum(atX, y, atZ, 1, 0, 1.3, 4, { colour: trim, edge: 0.9 }, Math.PI / 4)
  if (which === 1) kit.ball(atX, y, atZ, 1.2, 1.1, 1.2, { colour: roof, edge: 0.25 }, 16, 0)
  if (which === 2) kit.box(atX, y, atZ, 2.4, 0.5, 2, { colour: wall, edge: 0.35 }).box(atX, y + 0.5, atZ, 1.6, 0.5, 1.3, { colour: roof, edge: 0.6 }).box(atX, y + 1, atZ, 0.8, 0.5, 0.6, { colour: trim, glow: 1, edge: 0 })
  if (which === 3) kit.ring(atX, y + 0.9, atZ, 0.9, 0.58, 0.35, { colour: trim, edge: 0.4 })
}
/** The way in glows, because it leads to a different room than there is space for. */
export function door(kit: Kit, z: number, { roof, trim }: Paintwork): void {
  const wide = HOUSE.door
  const post = wide / 2 + 0.14
  const frame: Look = { colour: roof, edge: 0.6 }
  kit.box(-post, 0, z + 0.02, 0.24, 2.05, 0.34, frame).box(post, 0, z + 0.02, 0.24, 2.05, 0.34, frame).box(0, 2.05, z + 0.02, wide + 0.52, 0.24, 0.42, frame)
  kit.box(0, 0, z, wide, 2.05, 0.06, DARK)
  for (let step = 0; step < 4; step += 1) {
    const [a, b, near] = [wide / 2 - 0.12 - step * 0.16, 1.93 - step * 0.22, z + 0.05 + step * 0.01]
    kit.quad([-a, 0.02, near], [a, 0.02, near], [a, b, near], [-a, b, near], { colour: step % 2 ? '#2a1458' : trim, glow: 1, edge: 0 })
  }
  kit.box(0, 0, z + 0.75, wide + 0.2, 0.06, 1, { colour: trim, edge: 0.4, glow: 0.3 })
}
export function porthole(kit: Kit, x: number, y: number, z: number, roof: string): void {
  kit.ring(x, y, z, 0.5, 0, 0.08, { colour: '#fff7c4', glow: 0.9, edge: 0 }).ring(x, y, z + 0.04, 0.62, 0.48, 0.12, { colour: roof, edge: 0.3 })
}
export function glassBricks(kit: Kit, x: number, y: number, z: number, high = 5): void {
  for (let i = 0; i < 2; i += 1) for (let j = 0; j < high; j += 1) kit.box(x + (i - 0.5) * 0.44, y + j * 0.42, z, 0.4, 0.38, 0.12, { colour: '#bff6ff', glow: 0.35, edge: 0.8 })
}

/** Where the neighbours live, and the vendor. The player's own house changes, and is in ./home-view. */
export function housesGeometry(): THREE.BufferGeometry {
  const kit = new Kit()
  for (const { slot, x, z } of HOUSES) {
    if (slot === 'home') continue
    const look = NEIGHBOURS[slot]
    kit.at(x, 0, z)
    storey(kit, 0, HOUSE.w, HOUSE.h, HOUSE.d, look)
    topper(kit, slot + 1, 0, HOUSE.h, 0, look)
    const front = HOUSE.d / 2 - 0.12
    door(kit, front, look)
    porthole(kit, -2, 1.55, front - 0.02, look.roof)
    glassBricks(kit, 2, 0.4, front - 0.02)
  }
  kioskParts(kit)
  kit.at(VENDOR.x, 0, VENDOR.z)
  const { w, d, h } = VENDOR
  kit.box(0, 0, 0, w, h, d, { colour: '#ff5fb4', edge: 0.7 }).box(0, h, 0, w + 0.15, 0.2, d + 0.15, { colour: '#fffb96', glow: 0.8, edge: 0 })
  kit.box(-0.3, 0.75, d / 2, 1.15, 1.35, 0.08, { colour: '#1d0f4a', edge: 0.8 })
  const wares = ['#05ffa1', '#fffb96', '#01e6ff', '#ff9a5c', '#b967ff', '#ff71ce', '#ffffff', '#01e6ff', '#05ffa1']
  wares.forEach((colour, index) => kit.box(-0.68 + (index % 3) * 0.38, 0.88 + Math.floor(index / 3) * 0.42, d / 2 + 0.07, 0.24, 0.24, 0.06, { colour, glow: 1, edge: 0 }))
  // It has a face, and the face is pleased to see you.
  kit.box(0.66, 1.45, d / 2, 0.5, 0.5, 0.1, { colour: '#0c2b3f', edge: 0.6 })
  kit.box(0.55, 1.68, d / 2 + 0.06, 0.07, 0.12, 0.04, { colour: '#7dfff0', glow: 1, edge: 0 }).box(0.77, 1.68, d / 2 + 0.06, 0.07, 0.12, 0.04, { colour: '#7dfff0', glow: 1, edge: 0 }).box(0.66, 1.55, d / 2 + 0.06, 0.2, 0.05, 0.04, { colour: '#7dfff0', glow: 1, edge: 0 })
  kit.box(-0.1, 0.18, d / 2, 1.4, 0.34, 0.06, DARK)
  return kit.build()
}
