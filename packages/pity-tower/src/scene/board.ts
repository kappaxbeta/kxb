import * as THREE from 'three'
import { at, far, GLITCH_REACH, GUEST_KINDS, GUESTS, landOf, LIGHTS, reachOf, spotOn, TOWER_KINDS, TOWERS, type Cue, type Game, type GuestKind, type TowerKind } from '../sim'
import { Batch } from './batch'
import { Flats } from './flats'
import { Floor } from './floor'
import { Glide } from './glide'
import { FLOATS, guestModel, TALL } from './guests'
import { GATE_COLOURS, GUEST_COLOURS, LEVEL_COLOURS, TOWER_COLOURS } from './palette'
import { X, Z } from './place'
import { Scenery } from './scenery'
import type { Show } from './show'
import { Sparks } from './sparks'
import { crownModel, FLOOR_HIGH, floorModel, FLOORS, footModel, gateModel, MUZZLE, towerModel } from './towers'

const colours = <K extends string>(of: Record<K, string>) => Object.fromEntries(Object.entries(of).map(([key, hex]) => [key, new THREE.Color(hex as string)])) as Record<K, THREE.Color>
const TOWER_PAINT = colours(TOWER_COLOURS)
const GUEST_PAINT = colours(GUEST_COLOURS)
const LEVEL_PAINT = LEVEL_COLOURS.map((hex) => new THREE.Color(hex))
const GATE_PAINT = GATE_COLOURS.map((hex) => new THREE.Color(hex))
const LIT = new THREE.Color('#ffb0dc')
const OUT = new THREE.Color('#2a1c55')
const GONE = new THREE.Color('#1b1038')
const LIFE = [new THREE.Color('#ff4f7a'), new THREE.Color('#ffd45c'), new THREE.Color('#6ff5cf')]
const spot = new THREE.Vector3()
const size = new THREE.Vector3()

/** The board and everybody on it: laid out afresh from the game on every frame. */
export class Board {
  readonly group = new THREE.Group()
  readonly floor = new Floor()
  readonly sparks = new Sparks()
  private scenery: Scenery
  private towers: Record<TowerKind, Batch[]>
  private guests: Record<GuestKind, Batch>
  private floors: Batch
  private foot: Batch
  private crown: Batch
  private gates: Batch
  private bars = new Flats(new THREE.PlaneGeometry(1, 1), 300, { on: true, order: 5 })
  private glide = new Glide()
  /** When each tower last grew, and last shot, by this machine's clock. */
  private grew = new Map<number, number>()
  private kicked = new Map<number, number>()
  private aims = new Map<number, number>()
  private flinch = 0
  private clock = 0
  private laid = 9

  constructor(material: THREE.Material) {
    const make = (geometry: THREE.BufferGeometry, room?: number) => new Batch(geometry, material, room)
    this.scenery = new Scenery(material)
    this.towers = Object.fromEntries(TOWER_KINDS.map((kind) => [kind, [1, 2, 3].map((level) => make(towerModel(kind, level)))])) as Record<TowerKind, Batch[]>
    this.guests = Object.fromEntries(GUEST_KINDS.map((kind) => [kind, make(guestModel(kind), 24)])) as Record<GuestKind, Batch>
    this.floors = make(floorModel())
    this.foot = make(footModel())
    this.crown = make(crownModel())
    this.gates = make(gateModel())
    this.group.add(this.floor.mesh, this.scenery.group, this.sparks.group, this.bars.mesh, ...this.batches().map((one) => one.mesh))
  }

  private batches(): Batch[] {
    return [...Object.values(this.towers).flat(), ...Object.values(this.guests), this.floors, this.foot, this.crown, this.gates]
  }

  /** Another land: nobody on it has been anywhere yet. */
  clear(): void {
    this.sparks.clear()
    this.glide = new Glide()
    this.grew.clear()
    this.kicked.clear()
    this.aims.clear()
  }

  update(game: Game, show: Show, camera: THREE.Camera, ahead: THREE.Vector2, dt: number): void {
    this.clock += dt
    this.flinch = Math.max(0, this.flinch - dt * 1.5)
    this.floor.deal(game.seed)
    // Turned by more than a cruise would: things that were behind the board are now in front of it.
    const quarter = Math.round(Math.atan2(-ahead.x, -ahead.y) / (Math.PI / 2))
    if (quarter !== this.laid) {
      this.laid = quarter
      this.scenery.lay(new THREE.Vector2(-Math.sin((quarter * Math.PI) / 2), -Math.cos((quarter * Math.PI) / 2)))
    }
    for (const batch of this.batches()) batch.begin()
    this.bars.begin()
    this.drawTowers(game, show)
    this.drawGuests(game, show, camera, dt)
    this.drawHouse(game)
    for (const batch of this.batches()) batch.end()
    this.bars.end()
    this.mark(game, show)
    this.sparks.update(dt)
  }

  private drawTowers(game: Game, show: Show): void {
    for (const one of game.towers) {
      const since = this.clock - (this.grew.get(one.id) ?? -9)
      const kick = Math.max(0, 1 - (this.clock - (this.kicked.get(one.id) ?? -9)) * 5)
      const turn = one.kind === 'bust' || one.kind === 'crt' ? (this.aims.get(one.id) ?? 0.5) : one.kind === 'palm' ? one.id * 1.7 : (one.id % 5) * 0.12 - 0.25
      const target = show.aiming && show.tile && far(one.x, one.y, show.tile.x, show.tile.y) <= GLITCH_REACH
      this.towers[one.kind][one.level - 1].add(X(one.x), 0, Z(one.y), {
        turn,
        size: 1 + kick * (one.kind === 'boombox' ? 0.1 : 0.03),
        roll: one.kind === 'palm' ? Math.sin(this.clock * 1.3 + one.id) * 0.03 : 0,
        tint: LEVEL_PAINT[one.level - 1],
        built: Math.min(1, since / 0.5),
        hit: target ? 0.35 + 0.3 * Math.sin(this.clock * 12) : 0,
        plan: one.dark > 0 ? 3 : 0,
        own: (one.id * 0.37) % 1,
      })
    }
    const { tool, tile } = show
    if (tool && tile) this.towers[tool][0].add(X(tile.x), 0, Z(tile.y), { tint: LEVEL_PAINT[0], plan: tile.fits ? 1 : 2, turn: 0.4 })
  }

  private drawGuests(game: Game, show: Show, camera: THREE.Camera, dt: number): void {
    const land = landOf(game.seed)
    this.glide.begin()
    for (const one of game.guests) {
      const { flies } = GUESTS[one.kind]
      const [x, y] = spotOn(land, one.gate, Math.max(0, one.along), flies === true)
      // Outside the gate they stand in a line, along the road that is not there.
      const slid = this.glide.at(one.id, x + Math.min(0, one.along), y, one.hp, dt, 10)
      const step = this.clock * GUESTS[one.kind].pace * 7 + one.id
      const waiting = one.along < 0
      const bob = one.kind === 'dolphin' ? Math.sin(this.clock * 3 + one.id) * 0.16 : one.kind === 'limo' || one.kind === 'skater' || waiting ? 0 : Math.abs(Math.sin(step)) * 0.06
      const roll = one.kind === 'limo' ? Math.sin(this.clock * 9 + one.id) * 0.02 : one.kind === 'skater' ? Math.sin(step * 0.4) * 0.16 : one.kind === 'dolphin' ? 0 : Math.sin(step) * 0.07
      const tilt = one.kind === 'dolphin' ? -Math.cos(this.clock * 3 + one.id) * 0.3 : one.kind === 'skater' ? 0.12 : 0
      this.guests[one.kind].add(X(slid.x), FLOATS[one.kind] + bob, Z(slid.y), { turn: waiting ? Math.PI / 2 : slid.turn, roll, tilt, hit: slid.hit * 0.8, own: (one.id * 0.61) % 1 })
      if (one.hp >= one.full - 0.5 || show.cruise) continue
      const share = Math.max(0, one.hp / one.full)
      const wide = one.kind === 'manager' ? 1.1 : one.kind === 'limo' ? 0.8 : 0.5
      const right = spot.set(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar((share - 1) * wide * 0.5).clone()
      const over = new THREE.Vector3(X(slid.x), TALL[one.kind] + 0.14, Z(slid.y))
      this.bars.put(over, camera.quaternion, size.set(wide + 0.06, 0.12, 1), GONE)
      this.bars.put(over.add(right), camera.quaternion, size.set(wide * share, 0.07, 1), LIFE[share > 0.6 ? 2 : share > 0.3 ? 1 : 0])
    }
    this.glide.end()
  }

  /** The gates, and the house itself with as many windows lit as there are lights left. */
  private drawHouse(game: Game): void {
    const land = landOf(game.seed)
    land.roads.forEach(({ cells: [[x, y]] }, gate) => this.gates.add(X(x) - 0.62, 0, Z(y), { tint: GATE_PAINT[gate] }))
    const [x, z] = [X(land.tower[0]) + 0.25, Z(land.tower[1])]
    const shake = this.flinch * Math.sin(this.clock * 60) * 0.05
    this.foot.add(x, 0, z, {})
    const perFloor = LIGHTS / FLOORS
    for (let floor = 0; floor < FLOORS; floor += 1) {
      const lit = Math.max(0, Math.min(1, (game.lights - floor * perFloor) / perFloor))
      this.floors.add(x + shake * floor * 0.3, 0.17 + floor * FLOOR_HIGH, z, { size: 1, tint: lit > 0 ? LIT : OUT, hit: lit > 0 && lit < 1 ? 0.12 + 0.12 * Math.sin(this.clock * 9) : 0, plan: lit === 0 ? 3 : 0, own: floor * 0.137 })
    }
    this.crown.add(x + shake * 3, 0.17 + FLOORS * FLOOR_HIGH, z, { tint: game.lights > 0 ? LIT : OUT })
  }

  /** Rings and tiles: how far a tower sees, where a new one would go. */
  private mark(game: Game, show: Show): void {
    const { uRing, uRingColour, uPick, uOffer, uGate } = this.floor.uniforms
    const { tool, tile, aiming } = show
    const chosen = game.towers.find((one) => one.id === show.chosen)
    const glows = (x: number, y: number) => landOf(game.seed).ground[at(x, y)] === 'glow'
    uRing.value.w = 0
    if (tile && aiming) uRing.value.set(X(tile.x), Z(tile.y), GLITCH_REACH, 1)
    else if (tile && tool) uRing.value.set(X(tile.x), Z(tile.y), reachOf(tool, 1, glows(tile.x, tile.y)), 1)
    else if (chosen) uRing.value.set(X(chosen.x), Z(chosen.y), reachOf(chosen.kind, chosen.level, glows(chosen.x, chosen.y)), 1)
    uRingColour.value.copy(aiming ? LIFE[0] : TOWER_PAINT[tool ?? chosen?.kind ?? 'slush'])
    uPick.value.set(tile ? X(tile.x) : 0, tile ? Z(tile.y) : 0, tile && !aiming ? (tile.fits ? 1 : 2) : 0)
    uOffer.value = tool ? 1 : 0
    uGate.value = show.gate
  }

  cue(cue: Cue, game: Game): void {
    const { sparks } = this
    const land = landOf(game.seed)
    const house = new THREE.Vector3(X(land.tower[0]), 1.2, Z(land.tower[1]))
    if (cue.type === 'built') {
      const tower = game.towers.find((one) => one.x === cue.x && one.y === cue.y)
      if (tower) this.grew.set(tower.id, this.clock)
      sparks.ring(new THREE.Vector3(X(cue.x), 0.06, Z(cue.y)), LEVEL_PAINT[cue.level - 1], 1.1)
    } else if (cue.type === 'sold') sparks.burst(new THREE.Vector3(X(cue.x), 0.5, Z(cue.y)), LIFE[1], 18, 2.4)
    else if (cue.type === 'hit') this.shoot(cue, game)
    else if (cue.type === 'fallen') {
      const where = new THREE.Vector3(X(cue.x), FLOATS[cue.kind] + 0.4, Z(cue.y))
      const big = cue.kind === 'manager' ? 5 : cue.kind === 'limo' ? 2.4 : 1
      sparks.burst(where, GUEST_PAINT[cue.kind], Math.round(9 * big), 1.8 + big * 0.5)
      if (big > 1) sparks.ring(where.setY(0.08), GUEST_PAINT[cue.kind], big * 0.7)
    } else if (cue.type === 'through') {
      this.flinch = 1
      sparks.burst(house, LIFE[0], 26, 3.4)
      sparks.ring(house.clone().setY(0.1), LIFE[0], 2.4, 0.7)
    } else if (cue.type === 'pity') {
      const [gx, gy] = land.roads[0].cells[0]
      sparks.petals(cue.side === 0 ? house.setY(3) : new THREE.Vector3(X(gx), 1.5, Z(gy)), cue.side === 0 ? 34 : 60)
    } else if (cue.type === 'glitch') sparks.ring(new THREE.Vector3(X(cue.x), 0.2, Z(cue.y)), LIFE[0], GLITCH_REACH + 0.3, 0.7)
    else if (cue.type === 'over' && cue.winner === 0) for (let one = 0; one < 4; one += 1) sparks.petals(house.clone().setY(1.5 + one), 110)
  }

  private shoot(cue: Extract<Cue, { type: 'hit' }>, game: Game): void {
    const tower = game.towers.find((one) => one.id === cue.tower)
    if (!tower) return
    const { sparks } = this
    const from = new THREE.Vector3(X(tower.x), MUZZLE[tower.kind][tower.level - 1], Z(tower.y))
    const colour = TOWER_PAINT[tower.kind]
    this.kicked.set(tower.id, this.clock)
    if (TOWERS[tower.kind].round) {
      // A slush only breathes; a boombox is the reason the windows rattle.
      if (tower.kind === 'boombox') sparks.ring(from.clone().setY(0.12), colour, reachOf(tower.kind, tower.level, false), 0.5)
      return
    }
    const targets = cue.guests.flatMap((id) => {
      const slid = this.glide.see(id)
      if (!slid) return []
      const guest = game.guests.find((one) => one.id === id)
      return [new THREE.Vector3(X(slid.x), (guest ? FLOATS[guest.kind] + TALL[guest.kind] * 0.4 : 0.5), Z(slid.y))]
    })
    if (targets.length === 0) return
    this.aims.set(tower.id, Math.atan2(targets[0].x - from.x, targets[0].z - from.z))
    if (tower.kind === 'palm') sparks.throwNut(from, targets[0], LIFE[1])
    else if (tower.kind === 'bust') {
      const side = new THREE.Vector3(targets[0].z - from.z, 0, from.x - targets[0].x).normalize().multiplyScalar(0.08)
      for (const eye of [-1, 1]) sparks.beam(from.clone().addScaledVector(side, eye), targets[0], GATE_PAINT[1], 0.045 + tower.level * 0.012, 0.3)
      sparks.burst(targets[0], GATE_PAINT[1], 7, 2)
    } else {
      let last = from
      for (const target of targets) {
        sparks.bolt(last, target, colour)
        last = target
      }
    }
  }

  dispose(): void {
    for (const batch of this.batches()) batch.dispose()
    this.bars.dispose()
    this.scenery.dispose()
    this.floor.dispose()
    this.sparks.dispose()
  }
}
