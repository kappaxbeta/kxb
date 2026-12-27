import * as THREE from 'three'
import { huddles, next, type Dir, type Room, type Tilted } from '../rules'
import { Batch } from './batch'
import { Flats } from './flats'
import { WAYS } from './floor'
import { armModel, lonerModel, shyModel } from './models'
import { COATS, GOLD, INK, PINK, time } from './palette'

/**
 * The people, as drawn. They slide faster and faster, stop where the rules say,
 * and once they have hold of somebody they turn round to look at them.
 */
type One = {
  x: number
  z: number
  from: { x: number; z: number }
  far: number
  /** How flat it was just squashed, which way it leans, how far under it is. */
  squash: number
  sunk: number
  wet: boolean
  stopped: boolean
  turn: number
  face: number
  hop: number
}
type Arm = { a: number; b: number; age: number }

/** Tiles per second, per second. */
const PULL = 52
const ARMS = new THREE.Color(PINK)
const HELD = new THREE.Color(GOLD)
const SHADE = new THREE.Color(INK)
const TINTS = COATS.map((colour) => new THREE.Color(colour))
const LYING = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)
const spot = new THREE.Vector3()
const size = new THREE.Vector3()

/** How long it takes to slide so far, in seconds. */
export const slideTime = (far: number) => Math.sqrt((2 * far) / PULL)

export class Crowd {
  readonly group = new THREE.Group()
  private ones: One[] = []
  private arms: Arm[] = []
  private room: Room | null = null
  private way: readonly [number, number] = [0, 0]
  private since = -1
  private loners: Batch
  private shy: Batch
  private links: Batch
  private shades = new Flats(new THREE.CircleGeometry(0.46, 20), 16, { opacity: 0.4 })

  constructor(glass: THREE.Material, private landed: (who: number, at: THREE.Vector3, far: number, wet: boolean) => void) {
    this.loners = new Batch(lonerModel(), glass, 8)
    this.shy = new Batch(shyModel(), glass, 1)
    this.links = new Batch(armModel(), glass, 12)
    this.group.add(this.shades.mesh, this.loners.mesh, this.shy.mesh, this.links.mesh)
  }

  /** Everybody where they are, with nothing moving. `known` keeps the arms that were there already. */
  put(room: Room, crowd: readonly number[], known = false): void {
    if (!known) this.arms = []
    this.room = room
    this.since = -1
    this.ones = crowd.map((tile, who) => {
      const at = { x: (tile % room.wide) - (room.wide - 1) / 2, z: Math.floor(tile / room.wide) - (room.high - 1) / 2 }
      const old = known ? this.ones[who] : undefined
      return { ...at, from: { ...at }, far: 0, squash: old?.squash ?? 0, sunk: 0, wet: false, stopped: true, turn: old?.turn ?? Math.sin(who * 2.4) * 0.7, face: Math.sin(who * 2.4) * 0.7, hop: 0 }
    })
    const arms: Arm[] = []
    crowd.forEach((tile, a) => {
      for (const dir of [1, 2] as const) {
        const b = crowd.indexOf(next(room, tile, dir))
        if (b < 0) continue
        arms.push(this.arms.find((arm) => arm.a === a && arm.b === b) ?? { a, b, age: 0 })
        // Each looks at the last one they got hold of.
        this.ones[a].face = dir === 1 ? Math.PI / 2 : 0
        this.ones[b].face = dir === 1 ? -Math.PI / 2 : Math.PI
      }
    })
    this.arms = arms
    const of = huddles(room, crowd)
    // Whoever has hold of the shy one is not going anywhere either, and their arms say so.
    this.stuck = crowd.map((_, who) => room.shy && of[who] === of[0])
  }
  private stuck: boolean[] = []

  slide({ far, wet }: Tilted, dir: Dir): void {
    this.way = WAYS[dir]
    this.since = 0
    this.ones.forEach((one, who) => Object.assign(one, { from: { x: one.x, z: one.z }, far: far[who], wet: wet.includes(who), stopped: far[who] === 0 }))
  }

  /** Everybody up in the air, one after the other. */
  cheer(): void {
    this.ones.forEach((one, who) => (one.hop = 1 + who * 0.12))
  }
  head = (who: number): THREE.Vector3 | null => {
    const one = this.ones[who]
    return one ? new THREE.Vector3(one.x, 1.02 - one.sunk, one.z) : null
  }

  update(dt: number): void {
    const { room } = this
    if (!room) return
    if (this.since >= 0) this.since += dt
    for (const batch of [this.loners, this.shy, this.links, this.shades]) batch.begin()
    this.ones.forEach((one, who) => {
      if (!one.stopped) {
        const gone = Math.min(one.far, 0.5 * PULL * this.since ** 2)
        one.x = one.from.x + this.way[0] * gone
        one.z = one.from.z + this.way[1] * gone
        if (gone >= one.far) {
          one.stopped = true
          one.squash = Math.min(1, 0.4 + one.far * 0.12)
          this.landed(who, new THREE.Vector3(one.x, 0, one.z), one.far, one.wet)
        }
      } else if (one.wet) one.sunk = Math.min(1.5, one.sunk + dt * 3)
      one.squash *= Math.exp(-dt * 9)
      one.hop = Math.max(0, one.hop - dt * 1.6)
      const off = Math.atan2(Math.sin(one.face - one.turn), Math.cos(one.face - one.turn))
      one.turn += off * (1 - Math.exp(-dt * 9))
      const sway = this.arms.some((arm) => arm.a === who || arm.b === who) ? 0 : Math.sin(time.value * 0.9 + who * 2) * 0.35
      const jump = one.hop > 0 && one.hop < 1 ? Math.abs(Math.sin(one.hop * Math.PI * 2)) * 0.35 : 0
      const bounce = Math.sin(one.squash * 9) * one.squash * 0.12
      const shy = room.shy && who === 0
      const batch = shy ? this.shy : this.loners
      batch.add(one.x, jump - one.sunk, one.z, { turn: shy ? 0 : one.turn + sway, tilt: bounce, size: 1 - one.squash * 0.07, tint: TINTS[who % TINTS.length], own: who * 0.17, hit: one.squash * 0.35 })
      if (one.sunk === 0) this.shades.put(spot.set(one.x + 0.05, 0.012, one.z + 0.06), LYING, size.setScalar(1 - jump * 0.6), SHADE)
    })
    for (const arm of this.arms) {
      arm.age = Math.min(1, arm.age + dt * 5)
      const [a, b] = [this.ones[arm.a], this.ones[arm.b]]
      if (!a || !b || a.sunk > 0 || b.sunk > 0) continue
      this.links.add((a.x + b.x) / 2, 0, (a.z + b.z) / 2, { turn: Math.abs(a.z - b.z) > 0.5 ? Math.PI / 2 : 0, size: arm.age, tint: this.stuck[arm.a] ? HELD : ARMS, hit: 1 - arm.age })
    }
    for (const batch of [this.loners, this.shy, this.links, this.shades]) batch.end()
  }

  dispose(): void {
    for (const batch of [this.loners, this.shy, this.links, this.shades]) batch.dispose()
  }
}
