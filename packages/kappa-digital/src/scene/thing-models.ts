import * as THREE from 'three'
import { circle, Kit, type Look } from './kit'
import { addParcel } from './parcel'

/** The furniture. Everything stands on zero, faces south, and fits the tiles ../village/things says it takes. */
const PINK: Look = { colour: '#ff8fd0' }
const CYAN: Look = { colour: '#6ff0ff' }
const WHITE: Look = { colour: '#fff6fd' }
const LILAC: Look = { colour: '#b99aff' }
const DARK: Look = { colour: '#2a1a5e', edge: 0.6 }
const MARBLE: Look = { colour: '#f4ecff', edge: 0.12 }
const lit = (colour: string): Look => ({ colour, glow: 1, edge: 0 })
const leaf = (colour: string): Look => ({ colour, edge: 0.25, sway: 0.8 })

function telly(kit: Kit, x: number, y: number, z: number, size: number, screen: string, turn = 0): void {
  kit.at(x, y, z, turn)
  kit.box(0, 0, 0, size, size * 0.8, size * 0.75, DARK).box(-size * 0.08, size * 0.1, size * 0.36, size * 0.7, size * 0.6, 0.06, lit(screen))
  for (let line = 0; line < 3; line += 1) kit.box(-size * 0.08, size * (0.2 + line * 0.16), size * 0.4, size * 0.7, size * 0.03, 0.03, lit('#ffffff'))
  kit.box(size * 0.38, size * 0.45, size * 0.37, size * 0.1, size * 0.1, 0.06, lit('#fffb96')).at()
}
function palmTop(kit: Kit, y: number, reach: number, colour: string, count = 7): void {
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2
    const [s, c] = [Math.sin(angle), Math.cos(angle)]
    const at = (r: number, h: number, side: number): [number, number, number] => [s * r * reach + c * side, y + h * reach, c * r * reach - s * side]
    const wide = 0.16 * reach
    kit.quad(at(0, 0, -wide * 0.3), at(0, 0, wide * 0.3), at(0.55, 0.22, wide), at(0.55, 0.22, -wide), leaf(colour), wide * 2, reach * 0.6)
    kit.quad(at(0.55, 0.22, -wide), at(0.55, 0.22, wide), at(1.05, -0.12, wide * 0.15), at(1.05, -0.12, -wide * 0.15), leaf(colour), wide * 2, reach * 0.6)
  }
}

const MODELS: Record<string, (kit: Kit) => void> = {
  gift: (kit) => addParcel(kit, 0, 0.62),
  chair(kit) {
    kit.drum(0, 0, 0, 0.26, 0.12, 0.3, 12, WHITE).drum(0, 0.3, 0.02, 0.3, 0.4, 0.12, 12, PINK)
    for (let rib = -2; rib <= 2; rib += 1) kit.at(rib * 0.13, 0.38, -0.26 + Math.abs(rib) * 0.05, 0, -0.18, -rib * 0.2).box(0, 0, 0, 0.13, 0.62 - Math.abs(rib) * 0.07, 0.08, PINK)
  },
  couch(kit) {
    kit.box(0, 0.06, 0.05, 1.8, 0.36, 0.78, CYAN).box(0, 0, 0.05, 1.7, 0.06, 0.7, lit('#ff71ce'))
    for (let hump = 0; hump < 5; hump += 1) kit.box(-0.72 + hump * 0.36, 0.4, -0.32, 0.36, 0.34 + Math.sin(hump * 1.5 + 0.8) * 0.14, 0.2, LILAC)
    for (const side of [-1, 1]) kit.box(side * 0.88, 0.06, 0.05, 0.16, 0.56, 0.78, PINK)
  },
  lounger(kit) {
    kit.box(0, 0.24, 0.25, 0.66, 0.08, 1.3, WHITE)
    for (let slat = 0; slat < 5; slat += 1) kit.box(0, 0.32, 0.8 - slat * 0.26, 0.6, 0.03, 0.14, PINK)
    kit.at(0, 0.27, -0.42, 0, 0.45).box(0, 0, -0.26, 0.66, 0.08, 0.6, WHITE).box(0, 0.08, -0.26, 0.5, 0.06, 0.3, CYAN).at()
    for (const [x, z] of [[-0.28, 0.8], [0.28, 0.8], [-0.28, -0.4], [0.28, -0.4]]) kit.box(x, 0, z, 0.07, 0.24, 0.07, LILAC)
  },
  towel(kit) {
    for (let i = 0; i < 3; i += 1) for (let j = 0; j < 7; j += 1) kit.box(-0.26 + i * 0.26, 0, -0.78 + j * 0.26, 0.26, 0.025, 0.26, { colour: (i + j) % 2 ? '#ffffff' : '#ff71ce', edge: 0 })
  },
  bed(kit) {
    kit.box(0, 0, 0, 1.86, 0.2, 1.86, LILAC).box(0, 0.2, 0.05, 1.72, 0.24, 1.7, { colour: '#6fdcff', edge: 0.6, glow: 0.35 })
    kit.box(0, 0.44, 0.45, 1.74, 0.03, 0.85, PINK)
    for (const side of [-1, 1]) kit.box(side * 0.44, 0.44, -0.62, 0.66, 0.12, 0.36, WHITE)
    kit.at(0, 0.2, -0.9).slab([...circle(0.93, 24).slice(0, 13)], null, 0, 0.12, { colour: '#ff9a5c', edge: 0.5 })
    for (let slat = 0; slat < 4; slat += 1) kit.box(0, 0.12 + slat * 0.17, 0.07, 1.7 - slat * 0.18, 0.05, 0.03, lit('#fffb96'))
  },
  table(kit) {
    kit.drum(0, 0, 0, 0.3, 0.3, 0.05, 14, PINK).box(0, 0.05, 0, 0.1, 0.45, 0.1, lit('#01e6ff')).drum(0, 0.52, 0, 0.42, 0.42, 0.06, 18, { colour: '#c9fbff', finish: 1, edge: 1 })
    kit.drum(0.1, 0.58, 0.05, 0.05, 0.12, 0.2, 10, { colour: '#ff9a5c', glow: 0.6 })
  },
  rug(kit) {
    kit.at(0, 0.012, 0, 0, -Math.PI / 2)
    kit.slab(circle(0.92, 30), null, 0, 0.02, { colour: '#ff9a5c', edge: 0.3 })
    for (let band = 0; band < 5; band += 1) kit.box(0, -0.12 - band * 0.16, 0.015, 1.76 - band * band * 0.05, 0.04 + band * 0.012, 0.01, { colour: '#b967ff', edge: 0 })
  },
  tile(kit) {
    for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) kit.box(-0.75 + i * 0.5, 0, -0.75 + j * 0.5, 0.5, 0.02, 0.5, { colour: (i + j) % 2 ? '#2a1a5e' : '#fff6fd', edge: 0.2 })
  },
  lamp(kit) {
    kit.drum(0, 0, 0, 0.22, 0.2, 0.06, 14, DARK).box(0, 0.06, 0, 0.06, 1.1, 0.06, WHITE).ball(0, 1.38, 0, 0.27, 0.27, 0.27, lit('#fff3b8'), 14)
  },
  fern(kit) {
    kit.drum(0, 0, 0, 0.2, 0.28, 0.36, 12, WHITE).box(0, 0.16, 0, 0.53, 0.05, 0.53, lit('#ff71ce'))
    palmTop(kit, 0.4, 0.55, '#2fd6a4', 9)
    palmTop(kit, 0.55, 0.4, '#7ff5c0', 6)
  },
  fence(kit) {
    for (const x of [-0.92, 0, 0.92]) kit.box(x, 0, 0, 0.1, 0.8, 0.1, WHITE)
    for (const [y, colour] of [[0.2, '#ff71ce'], [0.42, '#01e6ff'], [0.64, '#fffb96']] as const) kit.box(0, y, 0, 1.84, 0.04, 0.04, lit(colour))
  },
  telly(kit) {
    kit.box(0, 0, 0, 0.7, 0.2, 0.5, WHITE)
    telly(kit, 0, 0.2, 0, 0.82, '#5b7bff')
    kit.at(0.05, 0.85, 0, 0, 0, 0.5).box(0, 0, 0, 0.03, 0.4, 0.03, WHITE).at(-0.05, 0.85, 0, 0, 0, -0.5).box(0, 0, 0, 0.03, 0.4, 0.03, WHITE)
  },
  column(kit) {
    kit.box(0, 0, 0, 0.8, 0.18, 0.8, MARBLE).drum(0, 0.18, 0, 0.3, 0.26, 1.85, 8, MARBLE).drum(0, 2.03, 0, 0.26, 0.4, 0.17, 12, MARBLE).box(0, 2.2, 0, 0.84, 0.2, 0.84, MARBLE).box(0, 2.16, 0, 0.7, 0.04, 0.7, lit('#ff71ce'))
  },
  ruin(kit) {
    kit.box(0, 0, 0, 0.8, 0.18, 0.8, MARBLE).drum(0, 0.18, 0, 0.3, 0.29, 0.45, 8, MARBLE)
    kit.at(0.02, 0.6, 0, 0.3, 0.14, 0.2).drum(0, 0, 0, 0.29, 0.28, 0.24, 8, MARBLE).at()
    kit.box(0.28, 0.18, 0.28, 0.16, 0.14, 0.18, MARBLE)
  },
  boombox(kit) {
    kit.box(0, 0, 0, 0.92, 0.5, 0.3, { colour: '#ff71ce', edge: 0.7 }).box(0, 0.5, 0, 0.7, 0.05, 0.06, WHITE)
    for (const side of [-1, 1]) kit.at(side * 0.28, 0.22, 0.16).slab(circle(0.16, 16), null, 0, 0.06, DARK).slab(circle(0.08, 12), null, 0.04, 0.04, lit('#01e6ff'))
    kit.at().box(0, 0.12, 0.16, 0.2, 0.18, 0.04, lit('#fffb96'))
  },
  sign(kit) {
    // Not a word: a palm, a wave and a sun, which everybody can read.
    kit.box(-0.8, 0, 0, 0.08, 1.6, 0.08, WHITE).box(0.8, 0, 0, 0.08, 1.6, 0.08, WHITE).box(0, 0.55, 0, 1.7, 1.05, 0.08, { colour: '#1d0f4a', edge: 0.9 })
    kit.at(0.35, 1.2, 0.07).slab(circle(0.24, 18), circle(0.18, 18), 0, 0.04, lit('#ff9a5c'))
    kit.at(0, 0, 0.07)
    for (let wave = 0; wave < 7; wave += 1) kit.box(-0.6 + wave * 0.2, 0.68 + (wave % 2) * 0.08, 0, 0.2, 0.05, 0.04, lit('#01e6ff'))
    kit.box(-0.42, 0.8, 0, 0.05, 0.4, 0.04, lit('#05ffa1'))
    for (const turn of [-1.1, -0.45, 0.45, 1.1]) kit.at(-0.42, 1.18, 0.07, 0, 0, turn).box(0, 0, 0, 0.05, 0.28, 0.04, lit('#05ffa1'))
  },
  bust(kit) {
    kit.box(0, 0, 0, 0.72, 0.5, 0.72, LILAC).box(0, 0.5, 0, 0.8, 0.06, 0.8, lit('#01e6ff'))
    kit.drum(0, 0.56, 0, 0.34, 0.15, 0.28, 12, MARBLE).drum(0, 0.8, 0, 0.13, 0.13, 0.16, 10, MARBLE)
    kit.ball(0, 1.22, 0, 0.27, 0.34, 0.29, MARBLE, 14).box(0, 1.12, 0.28, 0.07, 0.16, 0.1, MARBLE)
    // Far too bright to look at the sea without them.
    kit.box(0, 1.24, 0.27, 0.56, 0.13, 0.08, DARK).box(0.12, 1.26, 0.32, 0.14, 0.05, 0.02, lit('#ff71ce'))
    for (let curl = 0; curl < 6; curl += 1) kit.ball(Math.sin(curl * 1.05 - 2.6) * 0.21, 1.5, Math.cos(curl * 1.05 - 2.6) * 0.18, 0.11, 0.1, 0.11, MARBLE, 8)
  },
  cabinet(kit) {
    kit.box(0, 0, -0.05, 0.8, 0.85, 0.75, { colour: '#7a4dff', edge: 0.8 }).box(0, 0.85, -0.22, 0.8, 0.95, 0.42, { colour: '#7a4dff', edge: 0.8 })
    kit.box(0, 1.8, -0.1, 0.84, 0.22, 0.6, lit('#ff71ce')).at(0, 1.05, 0.02, 0, -0.18).box(0, 0, 0, 0.64, 0.6, 0.05, lit('#01e6ff'))
    kit.box(-0.1, 0.1, 0.04, 0.12, 0.08, 0.02, lit('#fffb96')).box(0.12, 0.3, 0.04, 0.16, 0.08, 0.02, lit('#ffffff')).at()
    kit.box(0, 0.85, 0.18, 0.8, 0.07, 0.34, DARK).box(-0.2, 0.92, 0.2, 0.05, 0.14, 0.05, lit('#ff3f7f')).box(0.12, 0.92, 0.2, 0.09, 0.04, 0.09, lit('#05ffa1')).box(0.27, 0.92, 0.16, 0.09, 0.04, 0.09, lit('#fffb96'))
  },
  fountain(kit) {
    kit.drum(0, 0, 0, 0.92, 0.92, 0.36, 8, MARBLE).drum(0, 0.3, 0, 0.8, 0.8, 0.08, 8, { colour: '#59e6ff', glow: 0.8, edge: 0 })
    kit.box(0, 0.36, 0, 0.24, 0.6, 0.24, MARBLE).drum(0, 0.95, 0, 0.12, 0.42, 0.14, 8, MARBLE).drum(0, 1.07, 0, 0.36, 0.36, 0.04, 8, { colour: '#59e6ff', glow: 0.8, edge: 0 })
    for (let drop = 0; drop < 4; drop += 1) {
      const angle = (drop * Math.PI) / 2 + 0.4
      kit.box(Math.sin(angle) * 0.42, 0.4, Math.cos(angle) * 0.42, 0.09, 0.62, 0.09, { colour: '#c9fbff', glow: 0.7, edge: 0, finish: 1 })
    }
  },
  tub(kit) {
    const rim: Look = { colour: '#ff9fd2', edge: 0.7 }
    for (const [x, z, w, d] of [[0, 0.86, 1.88, 0.18], [0, -0.86, 1.88, 0.18], [0.86, 0, 0.18, 1.6], [-0.86, 0, 0.18, 1.6]]) kit.box(x, 0, z, w, 0.52, d, rim)
    kit.box(0, 0.05, 0, 1.6, 0.36, 1.6, { colour: '#6ff0ff', glow: 0.75, edge: 0 })
    for (const [x, z, r] of [[-0.5, 0.45, 0.14], [0.1, 0.55, 0.1], [0.55, 0.35, 0.16], [0.62, -0.5, 0.12], [-0.6, -0.5, 0.15]]) kit.ball(x, 0.42, z, r, r * 0.8, r, WHITE, 8)
  },
  tower(kit) {
    telly(kit, 0, 0, 0, 0.95, '#ff71ce')
    telly(kit, 0.04, 0.76, 0, 0.82, '#01e6ff', 0.25)
    telly(kit, -0.05, 1.42, 0, 0.72, '#b967ff', -0.3)
    telly(kit, 0.02, 2, 0, 0.6, '#05ffa1', 0.15)
  },
  orb(kit) {
    kit.drum(0, 0, 0, 0.36, 0.28, 0.12, 8, DARK).drum(0, 0.12, 0, 0.2, 0.2, 0.03, 8, lit('#01e6ff'))
    kit.ball(0, 1.2, 0, 0.34, 0.34, 0.34, { colour: '#ff71ce', glow: 0.7, edge: 0.9 }, 12)
    kit.at(0, 1.2, 0, 0.4, 1.2).slab(circle(0.55, 28), circle(0.49, 28), 0, 0.04, lit('#01e6ff')).at()
  },
}

const made = new Map<string, THREE.BufferGeometry>()
export function thingGeometry(kind: string): THREE.BufferGeometry {
  let geometry = made.get(kind)
  if (!geometry) {
    const kit = new Kit()
    MODELS[kind](kit)
    made.set(kind, (geometry = kit.build()))
  }
  return geometry
}
export const MODELLED = Object.keys(MODELS)
