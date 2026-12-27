import { BOOSTERS, type BoosterKind } from '../rules/boosters'
import { SPECIALS, type WeaponKind } from '../rules/weapons'
import { crowded, type Cover } from './cover'
import { heightAt, steepness, type Ground, type Point } from './ground'
import { RIM } from './land'
import { middleOf, type Nav } from './nav'
import { type Random } from './random'

/**
 * Where you arrive, and what is lying about.
 *
 * All of it is dealt out over the mainland (./nav), each new thing put as far
 * as it can be from the ones already down: throw a dozen darts, keep the
 * loneliest. That spreads them without a grid anybody could notice, and means
 * a walk in any direction finds something.
 */

export type Spot = Point & { y: number }
export type StandKind = BoosterKind | WeaponKind
export type Stand = Spot & { id: number; kind: StandKind }
export type Pad = Spot

/** The deal: every special weapon twice, and the boosters worth fighting over once. */
const DEAL: readonly StandKind[] = [
  ...SPECIALS,
  ...SPECIALS,
  ...BOOSTERS,
  'heart',
  'heart',
  'shield',
  'haste',
  'wings',
]

type Asked = { flat: number; room: number; inside: number }

function scatter(random: Random, ground: Ground, covers: readonly Cover[], nav: Nav, land: Uint8Array) {
  const cells: number[] = []
  land.forEach((here, cell) => {
    if (here && nav.open[cell]) cells.push(cell)
  })
  const taken: Point[] = []

  const fits = (at: Point, asked: Asked): boolean =>
    at.x * at.x + at.z * at.z < (RIM - asked.inside) ** 2 &&
    steepness(ground, at.x, at.z) < asked.flat &&
    !crowded(covers, at.x, at.z, asked.room)

  const lonely = (at: Point, from: readonly Point[]): number =>
    from.reduce((least, other) => Math.min(least, (other.x - at.x) ** 2 + (other.z - at.z) ** 2), 1e9)

  /** The loneliest of a dozen that fit, or of anything on the mainland if the island is that rough. */
  return (among: Point[], asked: Asked): Spot => {
    let best: Point | null = null
    let far = -1
    let darts = 0
    for (let attempt = 0; attempt < 400 && darts < 14; attempt += 1) {
      const at = middleOf(cells[Math.floor(random() * cells.length)])
      if (!fits(at, attempt < 300 ? asked : { flat: 0.9, room: 0.7, inside: 2 })) continue
      darts += 1
      const gap = Math.min(lonely(at, among), lonely(at, taken) * 2)
      if (gap > far) {
        best = at
        far = gap
      }
    }
    const spot = best ?? middleOf(cells[0])
    among.push(spot)
    taken.push(spot)
    return { ...spot, y: heightAt(ground, spot.x, spot.z) }
  }
}

export function placeThings(
  random: Random,
  ground: Ground,
  covers: readonly Cover[],
  nav: Nav,
  land: Uint8Array,
): { spawns: Spot[]; stands: Stand[]; pads: Pad[] } {
  const place = scatter(random, ground, covers, nav, land)
  const arrivals: Point[] = []
  const finds: Point[] = []
  const jumps: Point[] = []
  const spawns = Array.from({ length: 12 }, () => place(arrivals, { flat: 0.45, room: 1, inside: 5 }))
  const stands = DEAL.map((kind, id) => ({ id, kind, ...place(finds, { flat: 0.55, room: 0.9, inside: 3 }) }))
  const pads = Array.from({ length: 6 }, () => place(jumps, { flat: 0.35, room: 1.6, inside: 8 }))
  return { spawns, stands, pads }
}
