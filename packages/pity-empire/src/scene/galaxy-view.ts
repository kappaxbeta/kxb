import * as THREE from 'three'
import { armed, cityOf, type Dig, type Game, type Planet, type Rock, type Ship } from '../sim'
import { Batch } from './batch'
import { asteroidModel, shipModel } from './bodies'
import type { Eye } from './eye'
import { Flats } from './flats'
import { Globe } from './globe'
import { Marks } from './marks'
import { flagOf, GOLD, GOOD_COLOURS } from './palette'
import type { Hit, Show } from './show'

/** All of it: planets by whose they are, asteroids by what is in them, and everybody on their way somewhere. */
const YELLOW = new THREE.Color(GOLD)
const UP = new THREE.Vector3(0, 1, 0)
const DASHES = 14

export class GalaxyView {
  readonly group = new THREE.Group()
  private globes: Globe[] = []
  private about = -1
  private marks = new Marks()
  private lines = new Flats(new THREE.BoxGeometry(1, 1, 1), 700)
  private rocks: Record<Rock['good'], Batch>
  private ships: { small: Batch; big: Batch; miner: Batch }
  private flags = [-1, 0, 1, 2, 3].map((id) => new THREE.Color(flagOf(id)))
  private clock = 0
  private a = new THREE.Vector3()
  private b = new THREE.Vector3()
  private size = new THREE.Vector3()
  private turn = new THREE.Quaternion()

  constructor(material: THREE.Material) {
    const rock = (good: Rock['good']) => new Batch(asteroidModel(GOOD_COLOURS[good]), material, 8)
    this.rocks = { metal: rock('metal'), stone: rock('stone'), gold: rock('gold') }
    this.ships = { small: new Batch(shipModel('fighter'), material, 16), big: new Batch(shipModel('frigate'), material, 16), miner: new Batch(shipModel('miner'), material, 16) }
    this.group.add(this.marks.group, this.lines.mesh, ...[...Object.values(this.rocks), ...Object.values(this.ships)].map((one) => one.mesh))
  }

  private flag = (owner: number): THREE.Color => this.flags[owner + 1] ?? this.flags[0]

  update(game: Game, show: Show, eye: Eye, dt: number): void {
    this.clock += dt
    if (this.about !== game.seed || this.globes.length !== game.planets.length) this.people(game)
    this.marks.begin()
    this.lines.begin()
    for (const batch of [...Object.values(this.rocks), ...Object.values(this.ships)]) batch.begin()

    game.planets.forEach((planet, index) => {
      const globe = this.globes[index]
      globe.mesh.rotation.y += dt * 0.12
      globe.wear(flagOf(planet.owner), cityOf(planet)?.level ?? 0, planet.owner === show.me && (armed(planet, planet.owner) || planet.troops.some((one) => one.owner !== planet.owner)))
      if (planet.owner >= 0) this.marks.ring(planet.x, -1.2, planet.y, 4, this.flag(planet.owner))
      if (planet.id === show.planet) this.marks.square(planet.x, -1.2, planet.y, 9.4, YELLOW)
      // Whoever is parked there, as a few lights going round.
      const owners = [...new Set(planet.ships.map((one) => one.owner))]
      owners.forEach((owner, ring) => {
        const count = Math.min(6, planet.ships.filter((one) => one.owner === owner).length)
        for (let at = 0; at < count; at += 1) {
          const angle = this.clock * 0.5 + (at / count) * Math.PI * 2 + ring
          this.ships.small.add(planet.x + Math.cos(angle) * (4 + ring), 0, planet.y + Math.sin(angle) * (4 + ring), { turn: -angle, tint: this.flag(owner), size: 0.9 })
        }
      })
    })
    for (const rock of game.rocks) {
      const size = 0.7 + (rock.left / rock.full) * 0.7
      this.rocks[rock.good].add(rock.x, 0, rock.y, { turn: this.clock * 0.2 + rock.id, tilt: 0.3, size })
      if (rock.id === show.rock) this.marks.square(rock.x, -1, rock.y, 5, YELLOW)
    }
    for (const fleet of game.fleets) {
      const from = game.planets[fleet.from]
      const to = game.planets[fleet.to]
      this.convoy([from.x, from.y], [to.x, to.y], 1 - fleet.left / fleet.total, fleet.ships, fleet.owner)
    }
    for (const dig of game.digs) this.haul(game, dig)
    if (show.route) {
      const from = game.planets[show.route.from]
      const to = game.planets[show.route.to]
      if (from && to) this.dashes([from.x, from.y], [to.x, to.y], YELLOW, 0.22)
    }

    this.lines.end()
    this.marks.end()
    for (const batch of [...Object.values(this.rocks), ...Object.values(this.ships)]) batch.end()
  }

  private haul(game: Game, dig: Dig): void {
    const rock = game.rocks.find((one) => one.id === dig.rock)
    const home = game.planets[dig.planet]
    if (!rock) return
    const gone = 1 - dig.left / dig.total
    if (dig.phase === 'dig') {
      const wobble = Math.sin(this.clock * 20) * 0.05
      this.ships.miner.add(rock.x + 1.7 + wobble, 0.5, rock.y, { turn: -Math.PI / 2, tint: this.flag(dig.owner) })
      return
    }
    const out = dig.phase === 'out'
    this.convoy(out ? [home.x, home.y] : [rock.x, rock.y], out ? [rock.x, rock.y] : [home.x, home.y], gone, dig.ships, dig.owner)
  }

  private convoy(from: [number, number], to: [number, number], gone: number, ships: readonly Ship[], owner: number): void {
    this.dashes(from, to, this.flag(owner), 0.1)
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
    const turn = Math.atan2(dx, dy)
    const far = Math.max(0.1, Math.hypot(dx, dy))
    ships.slice(0, 9).forEach((ship, index) => {
      const row = Math.ceil(index / 2)
      const side = (index % 2 ? 1 : -1) * row * 0.95
      const x = from[0] + dx * gone - (dx / far) * row * 1.1 + (dy / far) * side
      const y = from[1] + dy * gone - (dy / far) * row * 1.1 - (dx / far) * side
      const batch = ship.kind === 'miner' ? this.ships.miner : ship.kind === 'fighter' ? this.ships.small : this.ships.big
      batch.add(x, 0.6, y, { turn, tint: this.flag(owner), size: ship.kind === 'cruiser' ? 1.2 : 0.8 })
    })
  }

  private dashes(from: [number, number], to: [number, number], colour: THREE.Color, wide: number): void {
    this.a.set(from[0], -0.4, from[1])
    this.b.set(to[0], -0.4, to[1])
    const long = this.a.distanceTo(this.b)
    this.turn.setFromAxisAngle(UP, Math.atan2(to[0] - from[0], to[1] - from[1]))
    const run = (this.clock * 0.6) % 1
    for (let index = 0; index < DASHES; index += 1) {
      const t = (index + run) / DASHES
      this.lines.put(new THREE.Vector3().lerpVectors(this.a, this.b, t), this.turn, this.size.set(wide, wide, (long / DASHES) * 0.45), colour)
    }
  }

  private people(game: Game): void {
    for (const globe of this.globes) {
      this.group.remove(globe.mesh)
      globe.dispose()
    }
    this.about = game.seed
    this.globes = game.planets.map((planet: Planet) => {
      const globe = new Globe(planet.trait, planet.seed, 2.5)
      globe.mesh.position.set(planet.x, 0, planet.y)
      this.group.add(globe.mesh)
      return globe
    })
  }

  pick(game: Game, near: (x: number, y: number, z: number) => number, reach: number): Hit {
    let best: Hit = null
    let least = Math.max(24, reach)
    for (const one of game.planets) {
      const far = near(one.x, 0, one.y)
      if (far < least) [best, least] = [{ what: 'planet', id: one.id }, far]
    }
    for (const one of game.rocks) {
      const far = near(one.x, 0, one.y)
      if (far < Math.min(least, Math.max(22, reach * 0.6))) [best, least] = [{ what: 'rock', id: one.id }, far]
    }
    return best
  }

  dispose(): void {
    for (const globe of this.globes) globe.dispose()
    for (const batch of [...Object.values(this.rocks), ...Object.values(this.ships)]) batch.dispose()
    this.lines.dispose()
    this.marks.dispose()
  }
}
