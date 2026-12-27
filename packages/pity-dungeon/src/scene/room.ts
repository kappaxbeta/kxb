import type { BufferGeometry } from 'three'
import { SIZE } from '../rules'
import { Kit, type Look } from './kit'
import { CYAN, GOLD, INK, MARBLE, MINT, PEACH, PINK, VIOLET } from './palette'
import { EDGE } from './place'

/** What stands still: whatever a floor has for pillars, and the wall at the back with the way on in it. */
const STONE: Look = { colour: MARBLE, marble: 1 }

const PILLARS: ((kit: Kit) => void)[] = [
  // The food court had pretensions: a column, and it is broken.
  (kit) => {
    kit.box(0, 0, 0, 0.86, 0.12, 0.86, STONE).drum(0, 0.12, 0, 0.36, 0.3, 0.56, 10, STONE).drum(0, 0.68, 0, 0.3, 0.12, 0.09, 7, STONE, 0.4)
    kit.box(0, 0.115, 0, 0.9, 0.02, 0.9, { colour: PINK, glow: 1 })
  },
  // The pool has planters.
  (kit) => {
    kit.drum(0, 0, 0, 0.4, 0.44, 0.34, 8, { colour: MARBLE, marble: 0.8 }).drum(0, 0.34, 0, 0.45, 0.45, 0.04, 8, { colour: CYAN, glow: 1 }).drum(0, 0.36, 0, 0.06, 0.045, 0.4, 6, { colour: PEACH, glow: 0.3 })
    for (let leaf = 0; leaf < 7; leaf += 1) {
      const turn = (leaf / 7) * Math.PI * 2
      kit.at(0, 0.74, 0, turn).sheet([-0.07, 0, 0.02], [0.07, 0, 0.02], [0.1, 0.1, 0.26], [-0.1, 0.1, 0.26], { colour: MINT, glow: 0.5 }).sheet([-0.1, 0.1, 0.26], [0.1, 0.1, 0.26], [0.01, -0.05, 0.47], [-0.01, -0.05, 0.47], { colour: MINT, glow: 0.35 })
    }
    kit.at(0, 0, 0)
  },
  // The office has whatever this is: monitors, stacked, still on.
  (kit) => {
    kit.box(0, 0, 0, 0.84, 0.42, 0.78, { colour: '#cbb8d8', glow: 0.25 }).box(0, 0.06, 0.4, 0.66, 0.3, 0.02, { colour: INK, glow: 1 })
    kit.box(-0.06, 0.12, 0.415, 0.4, 0.05, 0.01, { colour: GOLD, glow: 1 }).box(-0.14, 0.22, 0.415, 0.24, 0.05, 0.01, { colour: GOLD, glow: 1 })
    kit.at(0.04, 0.42, -0.02, 0.24).box(0, 0, 0, 0.66, 0.36, 0.6, { colour: '#b7a2cc', glow: 0.25 }).box(0, 0.05, 0.31, 0.5, 0.26, 0.02, { colour: PINK, glow: 0.9 })
    kit.at(0, 0, 0)
  },
]
export const FLOOR_LOOKS = PILLARS.length

export function pillarModel(floor: number): BufferGeometry {
  const kit = new Kit().at(0, 0, 0)
  PILLARS[floor](kit)
  return kit.build()
}

/** The back wall, with a gap for the door in the middle, and posts at the corners you come past. */
export function wallModel(): BufferGeometry {
  const kit = new Kit().at(0, 0, 0)
  const back = -EDGE - 0.22
  const long = (SIZE - 1) / 2 + 0.4
  for (const side of [-1, 1]) {
    kit.box(side * (0.5 + long / 2), 0, back, long, 0.62, 0.34, { colour: VIOLET }).box(side * (0.5 + long / 2), 0.62, back, long, 0.05, 0.4, { colour: side < 0 ? CYAN : PINK, glow: 1 })
    kit.box(side * 0.58, 0, back, 0.18, 1.12, 0.42, STONE)
    kit.box(side * (EDGE + 0.22), 0, 0, 0.12, 0.09, SIZE, { colour: side < 0 ? CYAN : PINK, glow: 0.85 })
    kit.box(side * (EDGE + 0.22), 0, EDGE + 0.2, 0.34, 0.34, 0.34, STONE).box(side * (EDGE + 0.22), 0.34, EDGE + 0.2, 0.2, 0.2, 0.2, { colour: GOLD, glow: 1 })
  }
  kit.box(0, 1.12, back, 1.5, 0.16, 0.46, STONE)
  return kit.build()
}

/** What is in the doorway: a shutter, tinted by whoever draws it. */
export const doorModel = (): BufferGeometry => {
  const kit = new Kit().at(0, 0, 0)
  for (let slat = 0; slat < 7; slat += 1) kit.box(0, slat * 0.158, -EDGE - 0.26, 0.98, 0.13, 0.06, { colour: '#ffffff', team: 1, glow: 0.8 })
  return kit.build()
}
