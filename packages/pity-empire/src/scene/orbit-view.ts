import * as THREE from 'three'
import { ARENA, cityOf, SHIP_KINDS, SHIPS, type Cue, type Planet, type ShipKind } from '../sim'
import { Batch } from './batch'
import { shipModel } from './bodies'
import type { Eye } from './eye'
import { Fireworks } from './fireworks'
import { Glide } from './glide'
import { Globe } from './globe'
import { Marks } from './marks'
import { flagOf } from './palette'
import type { Hit, Show } from './show'

/** Above a planet: the planet, whoever is parked round it, and whoever would rather be. */
const WHITE = new THREE.Color('#ffffff')
const EDGE = new THREE.Color('#8a5cff')
const FOOT: Record<ShipKind, number> = { fighter: 0.8, frigate: 1.2, cruiser: 2, dropship: 1.1, miner: 0.9 }

export class OrbitView {
  readonly group = new THREE.Group()
  private globe: Globe | null = null
  private about = ''
  private marks = new Marks()
  private fireworks = new Fireworks()
  private glide = new Glide()
  private ships: Record<ShipKind, Batch>
  private flags = [-1, 0, 1, 2, 3].map((id) => new THREE.Color(flagOf(id)))

  constructor(material: THREE.Material) {
    this.ships = Object.fromEntries(SHIP_KINDS.map((kind) => [kind, new Batch(shipModel(kind), material, 24)])) as Record<ShipKind, Batch>
    this.group.add(this.marks.group, this.fireworks.group, ...Object.values(this.ships).map((one) => one.mesh))
  }

  private flag = (owner: number): THREE.Color => this.flags[owner + 1] ?? this.flags[0]

  update(planet: Planet, show: Show, eye: Eye, dt: number): void {
    const about = `${planet.id}:${planet.seed}:${planet.trait}`
    if (about !== this.about || !this.globe) {
      if (this.globe) {
        this.group.remove(this.globe.mesh)
        this.globe.dispose()
      }
      this.about = about
      this.fireworks.clear()
      this.globe = new Globe(planet.trait, planet.seed, 3.9)
      this.group.add(this.globe.mesh)
    }
    this.globe.mesh.rotation.y += dt * 0.05
    this.globe.wear(flagOf(planet.owner), cityOf(planet)?.level ?? 0, false)

    for (const batch of Object.values(this.ships)) batch.begin()
    this.marks.begin()
    this.marks.orbit(0, -0.6, 0, ARENA + 1.5, EDGE)
    this.marks.orbit(0, -0.6, 0, 8, EDGE)
    this.glide.begin()
    for (const one of planet.ships) {
      const at = this.glide.at(one.id, one.x, one.y, one.hp, dt, 7)
      const foe = one.foe ? planet.ships.find((other) => other.id === one.foe) : undefined
      if (foe && one.kind !== 'fighter') this.glide.face(one.id, foe.x, foe.y)
      const flag = this.flag(one.owner)
      const high = Math.sin(one.id * 2.4 + at.x * 0.2) * 0.35
      this.ships[one.kind].add(at.x, high, at.y, { turn: at.turn, tint: flag, hit: at.hit, own: one.id * 0.37 })
      const mine = show.chosen.has(one.id)
      if (mine) this.marks.ring(at.x, high - 0.4, at.y, FOOT[one.kind], WHITE)
      const share = one.hp / SHIPS[one.kind].hp
      if (mine || share < 0.99) this.marks.bar(at.x, high + FOOT[one.kind] + 0.3, at.y, FOOT[one.kind] * 1.3, share, eye.camera, 0.14)
      if (mine && one.order && !one.order.at) this.marks.ring(one.order.x, -0.4, one.order.y, 0.35, flag)
    }
    this.glide.end()
    this.marks.end()
    for (const batch of Object.values(this.ships)) batch.end()
    this.fireworks.update(dt)
  }

  cue(cue: Cue): void {
    if (cue.type === 'shot' && cue.space) {
      const wide = cue.by === 'cannon' ? 0.16 : { fighter: 0.05, frigate: 0.09, cruiser: 0.18, dropship: 0.04, miner: 0.04 }[cue.kind as ShipKind] ?? 0.06
      const far = Math.max(0.01, Math.hypot(cue.tx, cue.ty))
      const from = cue.by === 'cannon' ? new THREE.Vector3((cue.tx / far) * 3.9, 0, (cue.ty / far) * 3.9) : new THREE.Vector3(cue.x, 0, cue.y)
      this.fireworks.beam(from, new THREE.Vector3(cue.tx, 0, cue.ty), this.flag(cue.owner), wide, cue.kind === 'cruiser' || cue.by === 'cannon' ? 0.32 : 0.16)
    } else if (cue.type === 'boom' && cue.space) this.fireworks.blast(new THREE.Vector3(cue.x, 0, cue.y), 1.5 + cue.big)
  }

  pick(planet: Planet, sx: number, sy: number, near: (x: number, y: number, z: number) => number, eye: Eye): Hit {
    let best: Hit = null
    let least = 30
    for (const one of planet.ships) {
      const far = near(one.x, 0, one.y)
      if (far < least) [best, least] = [{ what: 'ship', id: one.id, owner: one.owner, x: one.x, y: one.y }, far]
    }
    if (best) return best
    const at = eye.ground(sx, sy)
    if (at && Math.hypot(at.x, at.z) < 4.2) return { what: 'planet', id: planet.id }
    return at ? { what: 'ground', x: at.x, y: at.z } : null
  }

  dispose(): void {
    this.globe?.dispose()
    for (const batch of Object.values(this.ships)) batch.dispose()
    this.marks.dispose()
    this.fireworks.dispose()
  }
}
