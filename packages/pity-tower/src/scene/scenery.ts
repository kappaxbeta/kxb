import * as THREE from 'three'
import { HIGH, WIDE } from '../sim'
import { Batch } from './batch'
import { Kit, type Look } from './kit'
import { CYAN, GOLD, MARBLE, MINT, PINK, VIOLET } from './palette'
import { towerModel } from './towers'

/**
 * What stands on the terrace and out in the sea, for no reason but the look:
 * columns, some of them broken, palms, busts, pyramids made of light.
 *
 * Nothing tall is put between the camera and the board, so all of it is laid
 * out again when the board is turned for a phone.
 */
const STONE: Look = { colour: MARBLE, marble: 1 }

function column(high: number, broken: boolean): THREE.BufferGeometry {
  const kit = new Kit().box(0, 0, 0, 0.62, 0.14, 0.62, STONE).drum(0, 0.14, 0, 0.25, 0.25, 0.08, 12, STONE)
  kit.at(0, 0.22, 0).drum(0, 0, 0, 0.2, 0.17, high, 12, STONE)
  if (broken) return kit.at(0.02, 0.22 + high, 0, 0.3, 0.2, 0.25).drum(0, -0.05, 0, 0.17, 0.11, 0.2, 7, STONE).at(0.75, 0.17, 0.3, 0.7, 0, Math.PI / 2).drum(0, 0, 0, 0.17, 0.17, 0.8, 12, STONE).build()
  return kit.drum(0, high, 0, 0.18, 0.3, 0.12, 12, STONE).box(0, high + 0.12, 0, 0.64, 0.12, 0.64, STONE).build()
}
function pyramid(): THREE.BufferGeometry {
  return new Kit().drum(0, 0, 0, 1.5, 0, 2, 4, { colour: CYAN, team: 1 }, Math.PI / 4).build()
}
function pool(): THREE.BufferGeometry {
  return new Kit().drum(0, 0, 0, 0.52, 0.52, 0.08, 20, STONE).drum(0, 0.08, 0, 0.42, 0.42, 0.02, 20, { colour: CYAN, glow: 0.7 }).drum(0, 0.1, 0, 0.06, 0.03, 0.5, 6, { colour: MINT, glow: 0.8 }).build()
}

type Thing = 'tall' | 'broken' | 'palm' | 'bust' | 'pyramid' | 'pool'
type Put = { thing: Thing; x: number; z: number; turn: number; size: number; high?: number; tint?: string }

export class Scenery {
  readonly group = new THREE.Group()
  private batches: Record<Thing, Batch>

  constructor(material: THREE.Material) {
    this.batches = {
      tall: new Batch(column(2.1, false), material),
      broken: new Batch(column(0.9, true), material),
      palm: new Batch(towerModel('palm', 3), material),
      bust: new Batch(towerModel('bust', 1), material),
      pyramid: new Batch(pyramid(), material),
      pool: new Batch(pool(), material),
    }
    for (const batch of Object.values(this.batches)) this.group.add(batch.mesh)
  }

  /** `ahead` is the way the camera looks along the ground. */
  lay(ahead: THREE.Vector2): void {
    for (const batch of Object.values(this.batches)) batch.begin()
    const side = new THREE.Vector2(-ahead.y, ahead.x)
    const half = (way: THREE.Vector2) => (Math.abs(way.x) * WIDE + Math.abs(way.y) * HIGH) / 2
    const [deep, broad] = [half(ahead), half(side)]
    const tint = new THREE.Color()
    // Along is how far ahead of the middle, across how far to the right of it.
    const put = (thing: Thing, along: number, across: number, look: Partial<Put> = {}) => {
      const x = ahead.x * along + side.x * across
      const z = ahead.y * along + side.y * across
      this.batches[thing].add(x, look.high ?? 0, z, { turn: (look.turn ?? 0) + Math.atan2(-ahead.x, -ahead.y), size: look.size ?? 1, tint: tint.set(look.tint ?? PINK), own: (x * 0.37 + z * 0.11) % 1 })
    }
    const back = deep + 1.05
    for (const across of [-0.78, -0.42, 0.42, 0.78]) put('tall', back, across * broad)
    put('palm', back, -broad * 0.98, { size: 1.35, turn: 0.4, tint: CYAN })
    put('palm', back, broad * 0.98, { size: 1.25, turn: 2, tint: PINK })
    put('bust', back, -broad * 0.6, { size: 1.5, turn: 0.25, tint: GOLD })
    put('bust', back, broad * 0.6, { size: 1.5, turn: -0.25, tint: GOLD })
    const edge = broad + 1.05
    for (const [hand, sway] of [[-1, 0.3], [1, -0.3]] as const) {
      put('palm', deep * 0.35, hand * edge, { size: 1.1, turn: sway * 4, tint: MINT })
      put('broken', -deep * 0.15, hand * edge, { turn: 1 + sway })
      put('pool', -deep * 0.62, hand * edge)
      put('pool', -deep - 1.05, hand * broad * 0.5)
    }
    // Far out, where the sea has swallowed something.
    put('pyramid', deep + 13, -broad - 6, { size: 2.2, tint: CYAN, high: -0.6 })
    put('pyramid', deep + 19, broad + 9, { size: 3.4, tint: VIOLET, high: -0.9 })
    put('pyramid', deep + 3, broad + 8, { size: 1.2, tint: PINK, high: -0.4 })
    put('broken', deep + 5, -broad - 5, { size: 2.2, high: -0.6, turn: 2 })
    put('bust', deep + 7, broad + 5.5, { size: 4.2, high: -2, turn: -0.5, tint: PINK })
    for (const batch of Object.values(this.batches)) batch.end()
  }

  dispose(): void {
    for (const batch of Object.values(this.batches)) batch.dispose()
  }
}
