import * as THREE from 'three'
import { Flats } from './flats'

/** Lasers and explosions: things that are over in half a second and never part of the war itself. */
type Beam = { from: THREE.Vector3; to: THREE.Vector3; colour: THREE.Color; wide: number; age: number; long: number }
type Blast = { at: THREE.Vector3; big: number; age: number }
type Spark = { at: THREE.Vector3; go: THREE.Vector3; colour: THREE.Color; age: number; long: number }

const UP = new THREE.Vector3(0, 1, 0)
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)
const NONE = new THREE.Quaternion()
const HOT = new THREE.Color('#fff0c0')
const PINK = new THREE.Color('#ff2f8f')
const mid = new THREE.Vector3()
const way = new THREE.Vector3()
const size = new THREE.Vector3()
const turn = new THREE.Quaternion()
const paint = new THREE.Color()

export class Fireworks {
  readonly group = new THREE.Group()
  private beams: Beam[] = []
  private blasts: Blast[] = []
  private sparks: Spark[] = []
  private lines = new Flats(new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), 260)
  private balls = new Flats(new THREE.IcosahedronGeometry(1, 1), 40, { opacity: 0.85 })
  private rings = new Flats(new THREE.RingGeometry(0.86, 1, 40), 40, { opacity: 0.8 })
  private bits = new Flats(new THREE.BoxGeometry(1, 1, 1), 420)

  constructor() {
    this.group.add(this.lines.mesh, this.balls.mesh, this.rings.mesh, this.bits.mesh)
  }

  clear(): void {
    this.beams = []
    this.blasts = []
    this.sparks = []
  }

  beam(from: THREE.Vector3, to: THREE.Vector3, colour: THREE.Color, wide: number, long = 0.16): void {
    if (this.beams.length < 250) this.beams.push({ from, to, colour, wide, age: 0, long })
    this.burst(to, colour, 2, 1.6)
  }

  blast(at: THREE.Vector3, big: number): void {
    if (this.blasts.length < 40) this.blasts.push({ at, big, age: 0 })
    this.burst(at, HOT, 8, 3 + big)
    this.burst(at, PINK, 8, 2 + big)
  }

  private burst(at: THREE.Vector3, colour: THREE.Color, count: number, speed: number): void {
    for (let index = 0; index < count && this.sparks.length < 420; index += 1) {
      const go = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.4 + Math.random()))
      this.sparks.push({ at: at.clone(), go, colour, age: 0, long: 0.3 + Math.random() * 0.4 })
    }
  }

  update(dt: number): void {
    this.lines.begin()
    for (const one of this.beams) {
      one.age += dt
      const left = 1 - one.age / one.long
      if (left <= 0) continue
      way.subVectors(one.to, one.from)
      const long = way.length()
      if (long < 0.01) continue
      turn.setFromUnitVectors(UP, way.divideScalar(long))
      mid.addVectors(one.from, one.to).multiplyScalar(0.5)
      this.lines.put(mid, turn, size.set(one.wide * left, long, one.wide * left), one.colour)
    }
    this.beams = this.beams.filter((one) => one.age < one.long)
    this.lines.end()

    this.balls.begin()
    this.rings.begin()
    for (const one of this.blasts) {
      one.age += dt
      const t = one.age / 0.55
      if (t >= 1) continue
      const reach = (0.4 + one.big * 0.35) * (1 - (1 - t) ** 3)
      const ball = reach * (1 - t) * 1.6
      this.balls.put(one.at, NONE, size.set(ball, ball, ball), paint.copy(HOT).lerp(PINK, t))
      this.rings.put(one.at, FLAT, size.set(reach * 2.4, reach * 2.4, 1), paint.copy(PINK).multiplyScalar(1 - t))
    }
    this.blasts = this.blasts.filter((one) => one.age < 0.55)
    this.balls.end()
    this.rings.end()

    this.bits.begin()
    for (const one of this.sparks) {
      one.age += dt
      one.go.y -= dt * 5
      one.at.addScaledVector(one.go, dt)
      const left = 1 - one.age / one.long
      if (left > 0) this.bits.put(one.at, NONE, size.setScalar(0.08 * left + 0.015), one.colour)
    }
    this.sparks = this.sparks.filter((one) => one.age < one.long)
    this.bits.end()
  }

  dispose(): void {
    for (const one of [this.lines, this.balls, this.rings, this.bits]) one.dispose()
  }
}
