import * as THREE from 'three'
import type { Wall } from '../../course'
import { box, Kit } from '../kit'
import { MOSS, someOf, STONE, vine } from './growth'

/** Built from its near end, with the face it is run along at x = 0 and the rest of it behind that. */
export function wall(wish: Wall, kit: Kit): void {
  const long = wish.s1 - wish.s0
  const { side } = wish
  const tall = wish.y1 - wish.y0
  const course = 1.15
  // From a little above the top to well into the mist.
  for (let y = tall + course; y > -14; y -= course) {
    const row = Math.round(y / course)
    let z = row % 2 === 0 ? 0 : -0.9
    while (z > -long) {
      const wide = Math.min(kit.between(1.5, 2.2), long + z)
      const broken = y > tall - course && kit.random() < 0.55
      if (!broken && wide > 0.3) {
        const deep = 1.2 + kit.between(0, 0.12)
        kit.add(box(deep, course - 0.07, wide - 0.07, side * (deep / 2 + kit.between(0, 0.05)), y - course / 2, z - wide / 2), (f) => (f.up > 0.6 ? someOf(kit, MOSS) : y < 1 ? '#7f8674' : someOf(kit, STONE)), { rough: 0.035 })
      }
      z -= wide
    }
  }
  // Arrows cut into it at the height of his feet: this is not scenery, this is the way.
  for (let z = -1.2; z > -long + 1; z -= 2.1) {
    for (const [up, turn] of [[0.27, 0.75], [-0.27, -0.75]] as const) {
      kit.add(new THREE.BoxGeometry(0.1, 0.17, 0.95).rotateX(turn).translate(-side * 0.03, 5.05 + up, z), '#fff0a6', { glow: 1, speckle: 0 })
    }
  }
  for (let n = 0; n < long / 3; n += 1) vine(kit, -side * 0.08, tall - kit.between(0, 0.6), -kit.between(0.3, long - 0.3), kit.between(0.8, 2))
}
