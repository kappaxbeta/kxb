import * as THREE from 'three'
import { HOUSE, HOUSES, STAGES, WALLS, type Village } from '../village'
import { door, glassBricks, porthole, storey, topper, type Paintwork } from './houses'
import { Kit, type Look } from './kit'

/** The player's own house at every stage, and the light it is drawn in before it is paid for. */
const TRIMS = ['#01e6ff', '#ff71ce', '#fffb96', '#b967ff', '#ff71ce', '#01e6ff', '#fffb96', '#05ffa1']
const lit = (colour: string): Look => ({ colour, glow: 1, edge: 0 })

const BUILT: ((kit: Kit, look: Paintwork, roof: number) => void)[] = [
  // A tent: two sheets leaning on each other, one of them on holiday.
  (kit, look) => {
    const { w, d, h } = STAGES[0].lot
    const back = HOUSE.d / 2 - d / 2
    const front = back + d / 2
    kit.at(0, 0, back).slab([[-w / 2, 0], [w / 2, 0], [0.1, h], [-0.1, h]], null, 0, d - 0.3, { colour: look.wall, edge: 0.7 }).at()
    for (let stripe = 0; stripe < 3; stripe += 1) kit.at(0, 0, back - 1.15 + stripe * 1.15).slab([[-w / 2 - 0.05, 0], [w / 2 + 0.05, 0], [0.12, h + 0.06], [-0.12, h + 0.06]], null, 0, 0.28, { colour: look.roof, edge: 0.4 }).at()
    // The way in: a flap that has been left open, and light where the rest of the room is.
    const z = front - 0.14
    kit.slab([[-0.8, 0], [0.8, 0], [0.05, 1.95], [-0.05, 1.95]], null, z, 0.06, { colour: '#2a1458', edge: 0 })
    for (let step = 0; step < 3; step += 1) {
      const size = 0.86 - step * 0.22
      kit.slab([[-0.8 * size, 0.02], [0.8 * size, 0.02], [0.04, 1.95 * size], [-0.04, 1.95 * size]], null, z + 0.04 + step * 0.012, 0.01, lit(step % 2 ? '#2a1458' : look.trim))
    }
    kit.box(0, 0, z + 0.75, HOUSE.door + 0.2, 0.06, 1, { colour: look.trim, edge: 0.4, glow: 0.3 })
    kit.box(0, h, back, 0.06, 0.7, 0.06, { colour: '#ffffff' }).box(0.26, h + 0.42, back, 0.46, 0.26, 0.04, lit(look.trim))
  },
  (kit, look, roof) => {
    ground(kit, look)
    topper(kit, roof, 0, HOUSE.h, 0, look)
  },
  (kit, look, roof) => {
    ground(kit, look)
    upstairs(kit, look)
    topper(kit, roof, -0.6, 5.2, -0.5, look)
  },
  (kit, look, roof) => {
    ground(kit, look)
    upstairs(kit, look)
    kit.at(-1.3, 0, -0.6)
    storey(kit, 5.2, 2.6, 2, 2.6, look)
    porthole(kit, 0, 6.05, 1.2, look.roof)
    kit.at()
    topper(kit, roof, -2.4, 7.2, -0.4, look)
    // Two columns and a sun, so that nobody takes it for a large house.
    for (const side of [-1, 1]) kit.drum(side * 1.35, 0, 2.75, 0.2, 0.17, 3.2, 14, { colour: '#f4ecff', edge: 0.12 }).box(side * 1.35, 0, 2.75, 0.52, 0.16, 0.52, { colour: '#ffffff' })
    kit.box(0, 3.2, 2.7, 3.5, 0.24, 0.8, { colour: look.roof, edge: 0.6 })
    kit.ring(1.75, 6.1, -0.4, 0.8, 0, 0.12, lit('#ffd36b'))
    for (let bar = 0; bar < 4; bar += 1) kit.box(1.75, 5.5 + bar * 0.2, -0.33, 1.7, 0.05 + (3 - bar) * 0.015, 0.03, lit(look.wall))
  },
]
function ground(kit: Kit, look: Paintwork): void {
  storey(kit, 0, HOUSE.w, HOUSE.h, HOUSE.d, look)
  const front = HOUSE.d / 2 - 0.12
  door(kit, front, look)
  porthole(kit, -2, 1.55, front - 0.02, look.roof)
  glassBricks(kit, 2, 0.4, front - 0.02)
}
function upstairs(kit: Kit, look: Paintwork): void {
  kit.at(-0.4, 0, -0.4)
  storey(kit, HOUSE.h, 4.8, 2, 4, look)
  glassBricks(kit, -1.4, HOUSE.h + 0.35, 1.86, 3)
  porthole(kit, 1, HOUSE.h + 0.95, 1.86, look.roof)
  kit.at()
  // A balcony rail, for leaning on and looking at the sun.
  for (let post = 0; post < 7; post += 1) kit.box(-2.85 + post * 0.95, HOUSE.h, 2.35, 0.06, 0.5, 0.06, { colour: '#ffffff' })
  kit.box(0, HOUSE.h + 0.5, 2.35, 5.8, 0.06, 0.08, lit(look.trim))
}

/** Poles as high as the next stage, filled with light as far as it has been paid for. */
function scaffold(kit: Kit, { stage, paid }: Village['home'], trim: string): void {
  const next = STAGES[stage + 1]
  if (!next || paid <= 0) return
  const share = paid / next.cost
  const { w, d, h } = next.lot
  const [x, z] = [w / 2 + 0.35, d / 2 + 0.3]
  for (const [px, pz] of [[-x, -z], [x, -z], [x, z], [-x, z]]) kit.box(px, 0, pz, 0.12, h, 0.12, { colour: '#fff6fd', edge: 0.5 }).box(px, 0, pz, 0.2, h * share, 0.2, lit(trim))
  // A rung for every metre that is paid for. In front they would be in the way of the door.
  for (let y = 1; y <= h * share; y += 1) {
    for (const side of [-1, 1]) kit.box(side * x, y, 0, 0.06, 0.06, z * 2, lit(trim))
    kit.box(0, y, -z, x * 2, 0.06, 0.06, lit(trim))
  }
}

export function homeGeometry(home: Village['home']): THREE.BufferGeometry {
  const kit = new Kit()
  const look = { wall: WALLS[home.wall], roof: '#fff2fb', trim: TRIMS[home.wall] }
  BUILT[home.stage](kit, look, home.roof)
  scaffold(kit, home, look.trim)
  const [{ x, z }] = HOUSES
  return kit.build().translate(x, 0, z)
}

let board: THREE.BufferGeometry | null = null
/** The plans, pinned up outside: a small house in white lines on blue. */
export function boardGeometry(): THREE.BufferGeometry {
  if (board) return board
  const kit = new Kit().box(-0.5, 0, 0, 0.08, 1.6, 0.08, { colour: '#fff6fd' }).box(0.5, 0, 0, 0.08, 1.6, 0.08, { colour: '#fff6fd' })
  kit.box(0, 0.55, 0.02, 1.2, 0.95, 0.08, { colour: '#3a4be0', edge: 0.9 })
  const line = lit('#ffffff')
  kit.box(0, 0.68, 0.07, 0.62, 0.03, 0.02, line).box(-0.3, 0.68, 0.07, 0.03, 0.4, 0.02, line).box(0.3, 0.68, 0.07, 0.03, 0.4, 0.02, line).box(0, 0.68, 0.07, 0.16, 0.24, 0.02, lit('#01e6ff'))
  for (const side of [-1, 1]) kit.at(side * 0.17, 1.2, 0.07, 0, 0, side * -0.62).box(0, -0.015, 0, 0.42, 0.03, 0.02, line)
  kit.at()
  return (board = kit.build())
}
