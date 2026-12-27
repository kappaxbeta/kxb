import * as THREE from 'three'
import { Flats } from './flats'
import { CYAN, GOLD, PINK } from './palette'

/** Lasers, coconuts, rings and confetti: things that are over in half a second and never part of the night itself. */
type Beam = { from: THREE.Vector3; to: THREE.Vector3; colour: THREE.Color; wide: number; age: number; long: number }
type Shot = { from: THREE.Vector3; to: THREE.Vector3; colour: THREE.Color; age: number; long: number; arc: number }
type Ring = { at: THREE.Vector3; colour: THREE.Color; reach: number; age: number; long: number }
type Bit = { at: THREE.Vector3; go: THREE.Vector3; colour: THREE.Color; age: number; long: number; fall: number }

const UP = new THREE.Vector3(0, 1, 0)
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)
const NONE = new THREE.Quaternion()
const mid = new THREE.Vector3()
const way = new THREE.Vector3()
const size = new THREE.Vector3()
const turn = new THREE.Quaternion()
const paint = new THREE.Color()
const PETALS = [new THREE.Color(PINK), new THREE.Color('#ffc3e0'), new THREE.Color(CYAN), new THREE.Color(GOLD)]
const MOST_BITS = 520

export class Sparks {
  readonly group = new THREE.Group()
  private beams: Beam[] = []
  private shots: Shot[] = []
  private rings: Ring[] = []
  private bits: Bit[] = []
  private lines = new Flats(new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), 200)
  private nuts = new Flats(new THREE.IcosahedronGeometry(1, 0), 120)
  private hoops = new Flats(new THREE.RingGeometry(0.9, 1, 44), 60, { opacity: 0.75 })
  private dust = new Flats(new THREE.BoxGeometry(1, 1, 1), MOST_BITS)

  constructor() {
    this.group.add(this.lines.mesh, this.nuts.mesh, this.hoops.mesh, this.dust.mesh)
  }

  clear(): void {
    this.beams = []
    this.shots = []
    this.rings = []
    this.bits = []
  }

  beam(from: THREE.Vector3, to: THREE.Vector3, colour: THREE.Color, wide: number, long: number): void {
    if (this.beams.length < 200) this.beams.push({ from, to, colour, wide, age: 0, long })
  }
  /** Lightning is a beam that cannot make up its mind. */
  bolt(from: THREE.Vector3, to: THREE.Vector3, colour: THREE.Color): void {
    let last = from
    for (let part = 1; part <= 4; part += 1) {
      const next = from.clone().lerp(to, part / 4)
      if (part < 4) next.add(way.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.34))
      this.beam(last, next, colour, 0.035, 0.18)
      last = next
    }
  }
  throwNut(from: THREE.Vector3, to: THREE.Vector3, colour: THREE.Color): void {
    if (this.shots.length < 120) this.shots.push({ from, to, colour, age: 0, long: 0.16, arc: 0.25 })
  }
  ring(at: THREE.Vector3, colour: THREE.Color, reach: number, long = 0.45): void {
    if (this.rings.length < 60) this.rings.push({ at, colour, reach, age: 0, long })
  }
  burst(at: THREE.Vector3, colour: THREE.Color, count: number, speed: number, fall = 6): void {
    for (let index = 0; index < count && this.bits.length < MOST_BITS; index += 1) {
      const go = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.4 + Math.random()))
      this.bits.push({ at: at.clone(), go, colour, age: 0, long: 0.35 + Math.random() * 0.45, fall })
    }
  }
  /** Flowers, for whoever is having a bad night. */
  petals(at: THREE.Vector3, count = 60): void {
    for (let index = 0; index < count && this.bits.length < MOST_BITS; index += 1) {
      const go = new THREE.Vector3((Math.random() - 0.5) * 3.4, 1.4 + Math.random() * 2, (Math.random() - 0.5) * 3.4)
      this.bits.push({ at: at.clone(), go, colour: PETALS[index % PETALS.length], age: 0, long: 1.6 + Math.random() * 1.2, fall: 1.7 })
    }
  }

  update(dt: number): void {
    const alive = <T extends { age: number; long: number }>(list: T[]): T[] => {
      for (const one of list) one.age += dt
      return list.filter((one) => one.age < one.long)
    }
    this.beams = alive(this.beams)
    this.shots = alive(this.shots)
    this.rings = alive(this.rings)
    this.bits = alive(this.bits)

    this.lines.begin()
    for (const { from, to, wide, age, long, colour } of this.beams) {
      const left = 1 - age / long
      const far = way.subVectors(to, from).length()
      if (far < 0.01) continue
      turn.setFromUnitVectors(UP, way.divideScalar(far))
      this.lines.put(mid.addVectors(from, to).multiplyScalar(0.5), turn, size.set(wide * left, far, wide * left), colour)
    }
    this.lines.end()
    this.nuts.begin()
    for (const { from, to, age, long, arc, colour } of this.shots) {
      const share = age / long
      mid.lerpVectors(from, to, share).y += Math.sin(share * Math.PI) * arc
      this.nuts.put(mid, NONE, size.setScalar(0.075), colour)
    }
    this.nuts.end()
    this.hoops.begin()
    for (const { at, colour, reach, age, long } of this.rings) {
      const share = age / long
      const wide = reach * (1 - (1 - share) ** 2)
      this.hoops.put(at, FLAT, size.set(wide, wide, 1), paint.copy(colour).multiplyScalar(1 - share))
    }
    this.hoops.end()
    this.dust.begin()
    for (const one of this.bits) {
      one.go.y -= dt * one.fall
      one.at.addScaledVector(one.go, dt)
      if (one.at.y < 0.03) one.at.y = 0.03
      const left = 1 - one.age / one.long
      this.dust.put(one.at, NONE, size.set(0.09 * left + 0.02, 0.03, 0.07 * left + 0.02), one.colour)
    }
    this.dust.end()
  }

  dispose(): void {
    for (const one of [this.lines, this.nuts, this.hoops, this.dust]) one.dispose()
  }
}
