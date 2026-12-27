import * as THREE from 'three'
import { Flats } from './flats'

/** What is drawn on top for the player's sake: who is chosen, how hurt they are, where they were sent. */
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)
const at = new THREE.Vector3()
const size = new THREE.Vector3()
const DARK = new THREE.Color('#12063a')
const WELL = new THREE.Color('#4dffb0')
const HURT = new THREE.Color('#ffb52e')
const DIRE = new THREE.Color('#ff3055')

export class Marks {
  readonly group = new THREE.Group()
  private rings = new Flats(new THREE.RingGeometry(0.82, 1, 28), 400, { opacity: 0.95 })
  /** The same ring for something the size of a planet: a hairline there, and enough corners to pass for round. */
  private orbits = new Flats(new THREE.RingGeometry(0.993, 1, 128), 24, { opacity: 0.8 })
  private squares = new Flats(new THREE.RingGeometry(0.93, 1.02, 4, 1, Math.PI / 4), 40, { opacity: 0.95 })
  private bars = new Flats(new THREE.PlaneGeometry(1, 1), 900, { on: true, order: 8 })

  constructor() {
    this.group.add(this.rings.mesh, this.orbits.mesh, this.squares.mesh, this.bars.mesh)
  }

  begin(): void {
    this.rings.begin()
    this.orbits.begin()
    this.squares.begin()
    this.bars.begin()
  }

  ring(x: number, y: number, z: number, radius: number, colour: THREE.Color): void {
    this.rings.put(at.set(x, y, z), FLAT, size.set(radius, radius, 1), colour)
  }

  orbit(x: number, y: number, z: number, radius: number, colour: THREE.Color): void {
    this.orbits.put(at.set(x, y, z), FLAT, size.set(radius, radius, 1), colour)
  }

  /** Round something with corners, `wide` cells across. */
  square(x: number, y: number, z: number, wide: number, colour: THREE.Color): void {
    const reach = wide * Math.SQRT1_2
    this.squares.put(at.set(x, y, z), FLAT, size.set(reach, reach, 1), colour)
  }

  bar(x: number, y: number, z: number, wide: number, share: number, camera: THREE.Camera, thick = 0.09): void {
    const full = Math.max(0, Math.min(1, share))
    this.bars.put(at.set(x, y, z), camera.quaternion, size.set(wide + 0.05, thick + 0.05, 1), DARK)
    at.set((full - 1) * wide * 0.5, 0, 0.01).applyQuaternion(camera.quaternion)
    at.set(at.x + x, at.y + y, at.z + z)
    this.bars.put(at, camera.quaternion, size.set(Math.max(0.01, wide * full), thick, 1), full > 0.6 ? WELL : full > 0.3 ? HURT : DIRE)
  }

  end(): void {
    this.rings.end()
    this.orbits.end()
    this.squares.end()
    this.bars.end()
  }

  dispose(): void {
    this.rings.dispose()
    this.orbits.dispose()
    this.squares.dispose()
    this.bars.dispose()
  }
}
