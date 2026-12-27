import { FIGURES, type Entry } from './figures'
import { Grower } from './grower'
import type { Block, Orb, Slab, Wall } from './pieces'
import { seeded } from './random'
import { regionAt } from './region'

/** Kappa starts at 0 with some solid ground behind him, because the cover looks at him from the front. */
const PORCH = 14

/**
 * A course that is always a little longer than anybody has run.
 *
 * It is laid in front (`reach`) and picked up behind (`forget`), so a run of
 * ten kilometres costs what a run of a hundred metres does. No figure
 * comes twice in a row, except the plain stepping stones.
 */
export class Course {
  private grower: Grower
  private last: Entry | null = null
  /** Which figures were laid, and where: for the tests, and for finding out what ended a run. */
  readonly laid: { name: string; s: number }[] = []

  constructor(readonly seed: number) {
    const g = new Grower(seeded(seed))
    this.grower = g
    g.s = -PORCH
    const porch = g.slab('stone', { long: PORCH + 16, half: 2.6 })
    for (let n = 0; n < 4; n += 1) g.orb(6 + n * 2, 0, porch.y + 1)
    this.reach(160)
  }

  get slabs(): readonly Slab[] {
    return this.grower.slabs
  }
  get walls(): readonly Wall[] {
    return this.grower.walls
  }
  get blocks(): readonly Block[] {
    return this.grower.blocks
  }
  get orbs(): readonly Orb[] {
    return this.grower.orbs
  }

  reach(to: number): void {
    while (this.grower.s < to) {
      const next = this.choose()
      this.laid.push({ name: next.name, s: this.grower.s })
      next.lay(this.grower)
      this.last = next
    }
  }

  private choose(): Entry {
    const { grower } = this
    const here = regionAt(grower.s).id
    const open = FIGURES.filter((one) => one.from <= grower.s && (one !== this.last || one.name === 'steps'))
    const weight = (one: Entry) => (one.likes === here ? 3 : 1)
    let at = grower.random() * open.reduce((sum, one) => sum + weight(one), 0)
    for (const one of open) if ((at -= weight(one)) <= 0) return one
    return open[open.length - 1]
  }

  /** Lets go of everything that ends before `s`. */
  forget(s: number): void {
    const g = this.grower
    if (g.slabs.length === 0 || g.slabs[0].s1 > s) return
    g.slabs = g.slabs.filter((one) => one.s1 > s)
    g.walls = g.walls.filter((one) => one.s1 > s)
    g.blocks = g.blocks.filter((one) => one.s1 > s)
    g.orbs = g.orbs.filter((one) => one.s > s)
  }
}
