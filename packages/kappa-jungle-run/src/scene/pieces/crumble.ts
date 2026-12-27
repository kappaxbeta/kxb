import type { Slab } from '../../course'
import { box, Kit } from '../kit'
import { someOf } from './growth'

/** Cracked tiles. Redder than anything safe, and in pieces already. */
export function crumble(slab: Slab, kit: Kit): void {
  const long = slab.s1 - slab.s0
  const wide = slab.half * 2
  const across = 3
  const along = Math.max(2, Math.round(long / 1.4))
  for (let i = 0; i < across; i += 1) {
    for (let n = 0; n < along; n += 1) {
      const w = wide / across
      const d = long / along
      const tall = kit.between(0.4, 0.9)
      kit.add(box(w - kit.between(0.05, 0.14), tall, d - kit.between(0.05, 0.14), -wide / 2 + w * (i + 0.5), -tall / 2 - kit.between(0, 0.05), -d * (n + 0.5)), (f) => (f.up > 0.5 ? someOf(kit, ['#e2a37c', '#d8946c', '#ecb48e']) : '#9a5f4c'), { rough: 0.04 })
    }
  }
  kit.add(box(wide * 0.5, 0.6, long * 0.5, 0, -1, -long / 2), '#7e4f42', { rough: 0.15 })
  kit.add(box(wide * 0.24, 0.8, long * 0.25, 0, -1.6, -long / 2), '#6e443a', { rough: 0.12 })
}
