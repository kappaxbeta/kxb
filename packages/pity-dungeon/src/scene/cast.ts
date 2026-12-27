import * as THREE from 'three'
import { BEASTS, HABITS, type Beast, type BeastKind, type Run } from '../rules'
import { hopOf, leanOf, moveOn, newActor, type Actor } from './actor'
import { Batch } from './batch'
import { beastModel, TALL, TURNS, yourModel } from './beasts'
import { Flats } from './flats'
import { GOLD, HABIT_COLOURS, time } from './palette'
import { X, Z } from './place'
import { spectreMaterial, spectreModel } from './spectre'

/**
 * Everybody in the room, drawn. Who they are and where comes from the run; how
 * they get there is ./actor. What floats over a head - hearts, a target, stars -
 * is here as well, because it has to move with the head.
 */
const KINDS = Object.keys(BEASTS) as BeastKind[]
const TINTS = Object.fromEntries(HABITS.map((habit) => [habit, new THREE.Color(HABIT_COLOURS[habit])])) as Record<(typeof HABITS)[number], THREE.Color>
const RED = new THREE.Color('#ff3b6b')
const GREY = new THREE.Color('#3a1f5c')
const MARK = new THREE.Color(GOLD)
const WHITE = new THREE.Color('#ffffff')
const FACING = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.75)
const at = new THREE.Vector3()
const size = new THREE.Vector3()
const turn = new THREE.Quaternion()
const UP = new THREE.Vector3(0, 1, 0)
const NONE = new THREE.Quaternion()
/** Everybody leans back a little, or from up here they would all be hats. */
const LEAN = 0.34
const SHADOW = new THREE.Color('#0a0424')

/** A chevron lying on the floor, pointing at +z. */
const arrow = (): THREE.BufferGeometry => {
  const shape = new THREE.Shape([[-0.17, -0.06], [0, 0.12], [0.17, -0.06], [0.17, -0.15], [0, 0.03], [-0.17, -0.15]].map(([x, y]) => new THREE.Vector2(x, y)))
  return new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2)
}

export class Cast {
  readonly group = new THREE.Group()
  readonly actors = new Map<number, Actor>()
  private beasts = new Map<BeastKind, Batch>()
  private you: Batch
  private ghosts: Batch
  private spectre = spectreMaterial()
  private pips = new Flats(new THREE.BoxGeometry(1, 1, 1), 160, { on: true, order: 5 })
  private rings = new Flats(new THREE.RingGeometry(0.8, 1, 24), 40, { opacity: 0.95, order: 4 })
  private ways = new Flats(arrow(), 40, { opacity: 0.9, order: 1 })
  private stars = new Flats(new THREE.OctahedronGeometry(1, 0), 60)
  private shades = new Flats(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), 40, { opacity: 0.35, order: 1 })

  constructor(glass: THREE.Material) {
    for (const kind of KINDS) this.beasts.set(kind, new Batch(beastModel(kind), glass, 8))
    this.you = new Batch(yourModel(), glass, 1)
    this.ghosts = new Batch(spectreModel(), this.spectre, 12)
    this.ghosts.mesh.renderOrder = 3
    this.group.add(...[...this.beasts.values()].map((one) => one.mesh), this.you.mesh, this.ghosts.mesh, this.pips.mesh, this.rings.mesh, this.ways.mesh, this.stars.mesh, this.shades.mesh)
  }

  /** Whoever is in this run and not on the floor yet comes in; whoever is not, and is not on their way out, goes. */
  match(run: Run): void {
    const here = new Set<number>()
    const add = (id: number, make: () => Actor) => {
      here.add(id)
      const known = this.actors.get(id)
      if (!known || known.gone >= 0) this.actors.set(id, make())
    }
    if (run.stage.at !== 'dead') add(0, () => newActor(0, 'you', run.you))
    for (const one of run.beasts) add(one.id, () => newActor(one.id, one.kind, one))
    for (const one of run.ghosts) add(-one.no, () => newActor(-one.no, 'ghost', one, one.habit))
    for (const [id, one] of this.actors) if (!here.has(id) && one.gone < 0) this.actors.delete(id)
  }

  clear(): void {
    this.actors.clear()
  }

  update(run: Run, dt: number, quiet: boolean): void {
    for (const batch of this.beasts.values()) batch.begin()
    for (const one of [this.you, this.ghosts, this.pips, this.rings, this.ways, this.stars, this.shades]) one.begin()
    const beasts = new Map(run.beasts.map((one) => [one.id, one]))
    const ghosts = new Map(run.ghosts.map((one) => [-one.no, one]))
    const taken = [...this.actors.values()].filter((one) => one.kind !== 'ghost')
    for (const [id, actor] of this.actors) {
      moveOn(actor, dt)
      if (actor.gone > 0.4) {
        this.actors.delete(id)
        continue
      }
      const lean = leanOf(actor)
      const x = actor.x + actor.lunge.x * lean
      const z = actor.z + actor.lunge.z * lean
      const out = actor.gone < 0 ? 1 : Math.max(0, 1 - actor.gone / 0.4)
      const big = (0.6 + 0.4 * actor.born) * (actor.gone < 0 ? 1 : 0.6 + out * 0.4)
      if (actor.kind === 'ghost') {
        const ghost = ghosts.get(id)
        actor.ready += (Number(ghost?.rest === 0) - actor.ready) * (1 - Math.exp(-dt * 6))
        const bob = Math.sin(time.value * 2.1 + id * 1.7) * 0.06
        const asleep = actor.habit === 'sleeper'
        // Sharing a tile, it hangs back over a shoulder: who is underneath matters more.
        const shares = Number(taken.some((one) => Math.hypot(one.to.x - actor.to.x, one.to.z - actor.to.z) < 0.5))
        actor.aside += (shares - actor.aside) * (1 - Math.exp(-dt * 8))
        this.ghosts.add(x + actor.aside * 0.34, (asleep ? 0.12 : 0.24 + bob) + actor.aside * 0.3, z - actor.aside * 0.42, { turn: Math.sin(actor.turn) * 0.7, tilt: asleep ? -0.9 : 0, lean: LEAN, size: (1.04 - actor.aside * 0.2) * actor.born, tint: TINTS[actor.habit ?? 'hugger'], hit: actor.ready, own: -id * 0.37 })
        continue
      }
      this.shades.put(at.set(x, 0.012, z), NONE, size.setScalar((actor.kind === 'manager' ? 0.46 : 0.32) * out), SHADOW)
      if (actor.kind === 'you') {
        this.you.add(x, hopOf(actor), z, { turn: actor.turn, lean: LEAN, hit: actor.hit, size: big * 1.16, built: out })
        continue
      }
      const beast = beasts.get(id)
      const faces = TURNS[actor.kind]
      const idle = actor.kind === 'cursor' || actor.kind === 'popup' ? Math.sin(time.value * 2.6 + id) * 0.05 : 0
      const dizzy = beast && beast.stun > 0 ? Math.sin(time.value * 12 + id) * 0.09 : 0
      this.beasts.get(actor.kind)?.add(x, hopOf(actor) + idle + (actor.gone > 0 ? actor.gone : 0), z, { turn: faces ? actor.turn : 0, lean: actor.kind === 'cube' ? 0 : LEAN, roll: dizzy, hit: actor.hit, size: big * (actor.kind === 'dolphin' ? 1.2 : 1), own: (id * 0.31) % 1, plan: actor.gone > 0 ? 3 : 0 })
      if (beast && actor.gone < 0) this.over(beast, x, z, quiet)
    }
    for (const batch of this.beasts.values()) batch.end()
    for (const one of [this.you, this.ghosts, this.pips, this.rings, this.ways, this.stars, this.shades]) one.end()
  }

  /** Hearts, and whatever else hangs over somebody. */
  private over(beast: Beast, x: number, z: number, quiet: boolean): void {
    const tall = TALL[beast.kind]
    const most = BEASTS[beast.kind].hp
    const wide = most > 6 ? 1.3 / most : 0.2
    this.pips.put(at.set(x, tall + 0.14, z), FACING, size.set(wide * 1.15 * most + 0.05, 0.19, 0.005), SHADOW)
    for (let index = 0; index < most; index += 1) {
      const left = x + (index - (most - 1) / 2) * wide * 1.15
      this.pips.put(at.set(left, tall + 0.14, z), FACING, size.set(wide * 0.92, 0.12, 0.01), index < beast.hp ? RED : GREY)
    }
    if (beast.marked) {
      const pulse = 0.34 + Math.sin(time.value * 8) * 0.03
      this.rings.put(at.set(x, tall * 0.55, z + 0.3), FACING, size.set(pulse, pulse, 1), MARK)
    }
    if (beast.stun > 0) {
      for (let index = 0; index < 3; index += 1) {
        const angle = time.value * 4 + (index / 3) * Math.PI * 2
        this.stars.put(at.set(x + Math.sin(angle) * 0.26, tall + 0.02, z + Math.cos(angle) * 0.26), NONE, size.setScalar(0.055), MARK)
      }
    }
    // Where it is going next, for anybody who would like to be there first.
    if (quiet && beast.stun === 0 && beast.plan.do === 'step') {
      const [dx, dz] = [X(beast.plan.to.x) - x, Z(beast.plan.to.y) - z]
      turn.setFromAxisAngle(UP, Math.atan2(dx, dz))
      const nudge = 0.52 + Math.sin(time.value * 5) * 0.03
      const far = Math.hypot(dx, dz) || 1
      this.ways.put(at.set(x + (dx / far) * nudge * Math.min(1.25, far), 0.03, z + (dz / far) * nudge * Math.min(1.25, far)), turn, size.setScalar(1), WHITE)
    }
  }

  dispose(): void {
    for (const one of [...this.beasts.values(), this.you, this.ghosts, this.pips, this.rings, this.ways, this.stars, this.shades]) one.dispose()
    this.spectre.dispose()
  }
}
