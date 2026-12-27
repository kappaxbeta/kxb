import type { Slab } from '../../course'
import { box, Kit } from '../kit'
import { flower, leg, MOSS, someOf, STONE, tuft, vine } from './growth'

/** An old temple floor with a lawn on it. Pale rim, because the rim is what a jump is aimed at. */
export function stone(slab: Slab, kit: Kit): void {
  const long = slab.s1 - slab.s0
  const wide = slab.half * 2
  const cuts = Math.max(2, Math.round(long / 2.2))
  kit.add(box(wide - 0.34, 0.5, long - 0.34, 0, -0.25, -long / 2, [3, 1, cuts]), (f) => (f.up > 0.5 ? someOf(kit, MOSS) : '#8a9a70'), { speckle: 0.13 })
  // The rim, in blocks.
  for (const side of [-1, 1]) {
    for (let n = 0; n < cuts; n += 1) {
      const each = long / cuts
      kit.add(box(0.4, 0.62, each - 0.07, side * (wide / 2 - 0.2), -0.31, -each * (n + 0.5)), someOf(kit, STONE), { rough: 0.045 })
    }
  }
  for (const [z, n] of [[-0.2, 0], [-long + 0.2, 1]] as const) {
    const blocks = Math.max(2, Math.round(wide / 1.3))
    for (let i = 0; i < blocks; i += 1) {
      const each = wide / blocks
      kit.add(box(each - 0.06, 0.64, 0.42, -wide / 2 + each * (i + 0.5), -0.31, z), n === 0 && i % 2 === 0 ? '#c9c5a8' : '#dcd7b8', { rough: 0.04 })
    }
  }
  kit.add(box(wide - 0.7, 0.9, long - 0.7, 0, -1, -long / 2, [2, 1, cuts]), (f) => (f.back > 0.5 ? '#7f8674' : '#73796a'), { rough: 0.12 })
  const legs = Math.max(1, Math.round(long / 9))
  for (let n = 0; n < legs; n += 1) leg(kit, 0, -1.3, -(long * (n + 0.5)) / legs, wide * 0.55, 1.9)

  for (let n = 0; n < long * 0.9; n += 1) {
    const side = kit.random() < 0.5 ? -1 : 1
    const x = side * kit.between(wide * 0.28, wide / 2 - 0.45)
    const z = -kit.between(0.6, long - 0.6)
    if (kit.random() < 0.22) flower(kit, x, 0, z)
    else tuft(kit, x, 0, z, 0.38)
  }
  for (let n = 0; n < long / 2.4; n += 1) vine(kit, (kit.random() < 0.5 ? -1 : 1) * (wide / 2 + 0.02), -0.1, -kit.between(0.4, long - 0.4), kit.between(1, 3))
}
