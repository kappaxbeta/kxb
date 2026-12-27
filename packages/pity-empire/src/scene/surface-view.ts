import * as THREE from 'three'
import { BUILDINGS, centre, forceOf, gridOf, hpOf, landOf, MIDDLE, SIDE, standing, STONE, TREE, TROOP_KINDS, VOID, type Building, type Cue, type Game, type Planet, type TroopKind } from '../sim'
import { Batch } from './batch'
import { citizenModel, crystalModel, palmModel, troopModel } from './bodies'
import type { Eye } from './eye'
import { Fireworks } from './fireworks'
import { Glide } from './glide'
import { Ground } from './ground'
import { houseModel, type Drawn } from './houses'
import { Marks } from './marks'
import { flagOf, GOLD, GOOD_COLOURS, MOODS } from './palette'
import type { Hit, Show } from './show'
import { Walkers } from './walkers'

/** A planet with your feet on it: the land, the city, and whoever is fighting over it. */
const WHITE = new THREE.Color('#ffffff')
const YELLOW = new THREE.Color(GOLD)
const FOLK = ['#ff7ab8', '#27e8ff', '#ffd23d', '#c9b8ff'].map((one) => new THREE.Color(one))
const jitter = (index: number, salt: number): number => {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453
  return value - Math.floor(value)
}

export class SurfaceView {
  readonly group = new THREE.Group()
  private ground = new Ground()
  private marks = new Marks()
  private fireworks = new Fireworks()
  private houses = new Map<string, Batch>()
  private tall = new Map<string, number>()
  private troops: Record<TroopKind, Batch>
  private folk: Batch
  private nature: Batch[]
  private walkers = new Walkers()
  private glide = new Glide()
  private hurt = new Map<number, { hp: number; hit: number }>()
  private flags = [-1, 0, 1, 2, 3].map((id) => new THREE.Color(flagOf(id)))
  private seen = ''
  private painted: unknown[] = []

  constructor(private material: THREE.Material) {
    this.troops = Object.fromEntries(TROOP_KINDS.map((kind) => [kind, new Batch(troopModel(kind), material, 32)])) as Record<TroopKind, Batch>
    this.folk = new Batch(citizenModel(), material, 70)
    this.nature = [palmModel(), crystalModel(GOOD_COLOURS.stone), crystalModel(GOOD_COLOURS.metal), crystalModel(GOOD_COLOURS.gold)].map((model) => new Batch(model, material, 64))
    this.group.add(this.ground.group, this.marks.group, this.fireworks.group, this.folk.mesh, ...this.nature.map((one) => one.mesh), ...Object.values(this.troops).map((one) => one.mesh))
  }

  flag = (owner: number): THREE.Color => this.flags[owner + 1] ?? this.flags[0]

  private house(kind: Drawn, level: number): Batch {
    const key = `${kind}${level}`
    let batch = this.houses.get(key)
    if (!batch) {
      const model = houseModel(kind, level)
      model.computeBoundingBox()
      this.tall.set(key, model.boundingBox?.max.y ?? 1)
      batch = new Batch(model, this.material, kind === 'wall' ? 64 : 8)
      this.houses.set(key, batch)
      this.group.add(batch.mesh)
    }
    return batch
  }

  update(game: Game, planet: Planet, show: Show, eye: Eye, dt: number): void {
    this.lay(planet, show)
    this.marks.begin()
    this.city(planet, show, eye, dt)
    this.army(planet, show, eye, dt)
    this.people(planet, dt)
    this.marks.end()
    this.fireworks.update(dt)
  }

  /** The ground and what grows on it, which only change when something is built. */
  private lay(planet: Planet, show: Show): void {
    const key = `${planet.id}:${planet.seed}:${planet.trait}:${planet.built}`
    const now = [key, show.hints, show.plan !== null]
    if (now.some((one, index) => one !== this.painted[index])) {
      this.ground.paint(planet, show.hints, show.plan !== null)
      this.painted = now
    }
    if (key === this.seen) return
    const moved = !this.seen.startsWith(`${planet.id}:${planet.seed}:`)
    this.seen = key
    if (moved) {
      this.ground.wear(MOODS[planet.trait])
      this.walkers.all.length = 0
      this.fireworks.clear()
      this.hurt.clear()
    }
    this.walkers.lay(planet)
    const land = landOf(planet)
    const { at } = gridOf(planet)
    for (const batch of this.nature) batch.begin()
    land.forEach((what, index) => {
      if (what < TREE || what >= VOID || at[index]) return
      const wood = what === TREE
      // Every tree, but only some of the crystals: the ground already says what the field is.
      if (!wood && jitter(index, 1) < 0.35) return
      const x = (index % SIDE) + 0.5 + (jitter(index, 2) - 0.5) * 0.5 - MIDDLE
      const z = Math.floor(index / SIDE) + 0.5 + (jitter(index, 3) - 0.5) * 0.5 - MIDDLE
      this.nature[wood ? 0 : what - STONE + 1].add(x, 0, z, { turn: jitter(index, 4) * 6.3, size: (wood ? 0.45 : 0.8) + jitter(index, 5) * (wood ? 0.35 : 0.5) })
    })
    for (const batch of this.nature) batch.end()
  }

  private city(planet: Planet, show: Show, eye: Eye, dt: number): void {
    for (const batch of this.houses.values()) batch.begin()
    const tint = this.flag(planet.owner)
    for (const one of planet.buildings) {
      if (one.kind === 'street') continue
      const [cx, cy] = centre(one)
      const x = cx - MIDDLE
      const z = cy - MIDDLE
      let hurt = this.hurt.get(one.id)
      if (!hurt) this.hurt.set(one.id, (hurt = { hp: one.hp, hit: 0 }))
      hurt.hit = one.hp < hurt.hp - 0.01 ? 1 : Math.max(0, hurt.hit - dt * 4)
      hurt.hp = one.hp
      const total = BUILDINGS[one.kind].secs * (one.level > 1 ? one.level * 0.8 : 1)
      const built = one.work > 0 ? Math.max(0.02, 1 - one.work / Math.max(0.1, total)) : 1
      // While it is growing, what it was still stands inside what it will be.
      if (built < 1 && one.level > 1) this.house(one.kind, one.level - 1).add(x, 0, z, { tint, own: one.id * 0.37 })
      this.house(one.kind, one.level).add(x, 0, z, { tint, built, hit: hurt.hit, own: one.id * 0.37 })
      const high = this.tall.get(`${one.kind}${one.level}`) ?? 1
      const full = hpOf(one.kind, one.level)
      if (one.hp < full * 0.995 && !show.cruise) this.marks.bar(x, high + 0.35, z, BUILDINGS[one.kind].size * 0.6, one.hp / full, eye.camera)
      if (show.building === one.id) this.marks.square(x, 0.05, z, BUILDINGS[one.kind].size + 0.25, YELLOW)
    }
    if (show.plan && show.plan.kind !== 'street') {
      const { kind, cells, fits } = show.plan
      for (const [px, py] of cells) {
        const [cx, cy] = centre({ kind, x: px, y: py })
        this.house(kind, 1).add(cx - MIDDLE, 0.02, cy - MIDDLE, { tint, plan: fits ? 1 : 2 })
      }
    }
    for (const batch of this.houses.values()) batch.end()
  }

  private army(planet: Planet, show: Show, eye: Eye, dt: number): void {
    for (const batch of Object.values(this.troops)) batch.begin()
    this.glide.begin()
    for (const one of planet.troops) {
      const at = this.glide.at(one.id, one.x, one.y, one.hp, dt)
      if (one.foe && !one.order) {
        const foe = planet.troops.find((other) => other.id === one.foe)
        if (foe) this.glide.face(one.id, foe.x, foe.y)
      }
      const x = at.x - MIDDLE
      const z = at.y - MIDDLE
      const step = Math.abs(Math.sin(at.x * 5 + at.y * 5)) * 0.05
      const flag = this.flag(one.owner)
      this.troops[one.kind].add(x, step, z, { turn: at.turn, tint: flag, hit: at.hit, size: 1.25 })
      const mine = show.chosen.has(one.id)
      if (show.cruise) continue
      if (mine) this.marks.ring(x, 0.06, z, one.kind === 'walker' ? 0.62 : 0.36, WHITE)
      const share = one.hp / forceOf(one.kind).hp
      if (mine || share < 0.99) this.marks.bar(x, one.kind === 'walker' ? 1.6 : 1.02, z, one.kind === 'walker' ? 0.8 : 0.46, share, eye.camera, 0.07)
      if (mine && one.order && !one.order.at) this.marks.ring(one.order.x - MIDDLE, 0.05, one.order.y - MIDDLE, 0.16, flag)
    }
    this.glide.end()
    for (const batch of Object.values(this.troops)) batch.end()
  }

  private people(planet: Planet, dt: number): void {
    this.walkers.update(planet.owner < 0 ? 0 : planet.people, dt)
    this.folk.begin()
    this.walkers.all.forEach((one, index) => {
      const side = 0.22
      const x = one.x + 0.5 + one.dx * one.t + one.dy * side
      const y = one.y + 0.5 + one.dy * one.t - one.dx * side
      this.folk.add(x - MIDDLE, Math.abs(Math.sin(one.t * 9)) * 0.05, y - MIDDLE, { turn: Math.atan2(one.dx, one.dy), tint: FOLK[index % FOLK.length] })
    })
    this.folk.end()
  }

  cue(cue: Cue, planet: Planet): void {
    if (cue.type === 'shot' && !cue.space) {
      const high = cue.by === 'tower' ? 1.9 : cue.kind === 'walker' ? 0.9 : 0.4
      const target = standing(planet, Math.floor(cue.tx), Math.floor(cue.ty))
      const wide = cue.by === 'tower' ? 0.055 : cue.kind === 'walker' ? 0.09 : cue.kind === 'sniper' ? 0.045 : 0.03
      this.fireworks.beam(new THREE.Vector3(cue.x - MIDDLE, high, cue.y - MIDDLE), new THREE.Vector3(cue.tx - MIDDLE, target ? 0.7 : 0.35, cue.ty - MIDDLE), this.flag(cue.owner), wide, cue.kind === 'sniper' ? 0.3 : 0.15)
    } else if (cue.type === 'shot' && cue.by === 'cannon') {
      // The other half of this one is seen from orbit.
      const gun = planet.buildings.find((one) => one.kind === 'cannon')
      if (!gun) return
      const [x, y] = centre(gun)
      this.fireworks.beam(new THREE.Vector3(x - MIDDLE, 1.4, y - MIDDLE), new THREE.Vector3(x - MIDDLE + cue.tx * 2, 45, y - MIDDLE + cue.ty * 2), this.flag(cue.owner), 0.12, 0.3)
    } else if (cue.type === 'boom' && !cue.space) this.fireworks.blast(new THREE.Vector3(cue.x - MIDDLE, 0.5, cue.y - MIDDLE), cue.big)
  }

  /** What a tap means: somebody near the finger first, then whatever stands there, then the ground. */
  pick(planet: Planet, sx: number, sy: number, near: (x: number, y: number, z: number) => number, eye: Eye): Hit {
    let best: Hit = null
    let least = 26
    for (const one of planet.troops) {
      const far = near(one.x - MIDDLE, 0.4, one.y - MIDDLE)
      if (far < least) [best, least] = [{ what: 'troop', id: one.id, owner: one.owner, x: one.x, y: one.y }, far]
    }
    if (best) return best
    const built = this.under(planet, sx, sy, eye)
    if (built) return { what: 'building', id: built.id, x: centre(built)[0], y: centre(built)[1] }
    const at = eye.ground(sx, sy)
    return at ? { what: 'ground', x: at.x + MIDDLE, y: at.z + MIDDLE } : null
  }

  /** Down the line of sight a slice at a time, so that a tower is hit at its top and not at the ground behind it. */
  private under(planet: Planet, sx: number, sy: number, eye: Eye): Building | null {
    for (let high = 5; high >= 0; high -= 0.25) {
      const at = eye.ground(sx, sy, high)
      if (!at) continue
      const one = standing(planet, Math.floor(at.x + MIDDLE), Math.floor(at.z + MIDDLE))
      if (one && (high === 0 || (one.kind !== 'street' && (this.tall.get(`${one.kind}${one.level}`) ?? 1) >= high))) return one
    }
    return null
  }

  dispose(): void {
    for (const batch of [...this.houses.values(), ...Object.values(this.troops), ...this.nature, this.folk]) batch.dispose()
    this.ground.dispose()
    this.marks.dispose()
    this.fireworks.dispose()
  }
}
