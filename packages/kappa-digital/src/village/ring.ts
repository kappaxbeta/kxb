import { HOUSE, HOUSES } from './land'
import { roomOf } from './home'
import { PLANTS } from './plants'
import type { Solid } from './solids'
import type { Place, Village } from './state'
import { floorAt } from './world'

/** How far apart two people stand who mean to settle something. */
export const APART = 2.1
/** Asked from up here, whatever stands somewhere is found by its top, however high that is. */
const SKY = 99
export interface Ring {
  x: number
  y: number
  z: number
}

/** The nearest level spot with room for two, and nothing between them and whoever watches from the south. */
export function ringNear(village: Village, place: Place, solids: readonly Solid[], me: { x: number; y: number; z: number }): Ring {
  let best: Ring | null = null
  let bar = Infinity
  for (let far = 0; far <= 11; far += 0.8)
    for (let step = 0; step < (far === 0 ? 1 : 12); step += 1) {
      const [x, z] = [me.x + Math.sin((step * Math.PI) / 6) * far, me.z + Math.cos((step * Math.PI) / 6) * far]
      const y = floorAt(village, place, solids, x, z, me.y + 0.4)
      if (y === null) continue
      let worse = far
      for (const dx of [-APART / 2 - 0.3, -APART / 2, 0, APART / 2, APART / 2 + 0.3])
        for (const dz of [-0.35, 0, 0.35]) if (floorAt(village, place, solids, x + dx, z + dz, SKY) !== y) worse += 6
      // What stands in front of them stands in the picture.
      for (let ahead = 0.8; ahead < 5; ahead += 0.7) for (const dx of [-1.2, 0, 1.2]) if ((floorAt(village, place, solids, x + dx, z + ahead, SKY) ?? y) > y + 0.7) worse += 1.2
      if (place === 'out')
        for (const one of village.plants) {
          // Crowns are wide, and the eye is low.
          const [side, ahead] = [Math.abs(one.x - x), one.z - z]
          if (PLANTS[one.kind].tree && side < 2.9 && ahead > -1.2 && ahead < 7.5) worse += ahead > 0 ? 7 : side < 1.9 ? 4 : 0
        }
      if (place === 'out') worse += HOUSES.some((one) => one.z > z && one.z - z < 9 && Math.abs(one.x - x) < HOUSE.w / 2 + 1) ? 9 : 0
      else if (Math.abs(x) > roomOf(village, place).w - 1.6) worse += 9
      if (worse < bar) {
        bar = worse
        best = { x, y, z }
      }
    }
  return best ?? { x: me.x, y: me.y, z: me.z }
}
