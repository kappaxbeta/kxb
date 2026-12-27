import * as THREE from 'three'
import { HIGH, WIDE } from '../sim'

/**
 * The camera. The board fits on the screen, so its first job is to find the
 * one place from which all of it can be seen between the bars at the top and
 * the bottom - and, on a phone held up, to turn the board on its end first.
 *
 * From there a person may come closer and look around, and never get lost.
 */
type Place = { x: number; z: number; reach: number; turn: number; tilt: number }
/** Shares of the screen's height and width that something else is standing in. */
export type Room = { top: number; bottom: number; left: number; right: number }

const LENS = 34
/** The board's corners, and a tower's height above two of them. */
const EDGES = ([[-1, -1, 0], [1, -1, 0], [-1, 1, 0], [1, 1, 0], [-1, -1, 0.9], [1, 1, 0.9]] as const).map(([x, z, y]) => new THREE.Vector3((x * (WIDE + 0.9)) / 2, y, (z * (HIGH + 0.9)) / 2))

export class Eye {
  readonly camera = new THREE.PerspectiveCamera(LENS, 1, 0.5, 1400)
  readonly now: Place = { x: 0, z: 0, reach: 26, turn: 0, tilt: 0.95 }
  readonly goal: Place = { x: 0, z: 0, reach: 26, turn: 0, tilt: 0.95 }
  /** True while the board stands on its end, gates below and tower above. */
  upright = false
  private home: Place = { ...this.goal }
  private room: Room = { top: 0, bottom: 0, left: 0, right: 0 }
  /** The top of the house, which has to be on the screen as well. */
  private peak = new THREE.Vector3(WIDE / 2, 0.9, 0)
  private shaking = 0
  /** On the cover nobody is steering: it drifts from side to side, low, with the sun ahead. */
  cruise = false
  private drift = 0

  size(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height)
    this.camera.fov = this.camera.aspect >= 1 ? LENS : LENS + 8
    this.camera.updateProjectionMatrix()
    this.upright = this.camera.aspect < 0.9
    this.settle()
  }
  give(room: Room): void {
    if (JSON.stringify(room) === JSON.stringify(this.room)) return
    this.room = room
    this.settle()
  }

  reachFor(x: number, y: number, z: number): void {
    this.peak.set(x, y, z)
    this.settle()
  }

  /** Works out the place that fits, and goes there. */
  settle(jump = false): void {
    if (this.cruise) return
    const { top, bottom, left, right } = this.room
    const place: Place = { x: 0, z: 0, reach: 30, turn: this.upright ? -Math.PI / 2 : 0, tilt: this.upright ? 0.98 : 0.92 }
    const free = { x: 1 - left - right, y: 1 - top - bottom }
    const aim = { x: left - right, y: bottom - top }
    const corner = new THREE.Vector3()
    for (let round = 0; round < 14; round += 1) {
      this.put(place)
      let [lowX, highX, lowY, highY] = [9, -9, 9, -9]
      for (const edge of [...EDGES, this.peak]) {
        corner.copy(edge).project(this.camera)
        lowX = Math.min(lowX, corner.x)
        highX = Math.max(highX, corner.x)
        lowY = Math.min(lowY, corner.y)
        highY = Math.max(highY, corner.y)
      }
      const middle = this.ground((lowX + highX) / 2, (lowY + highY) / 2)
      const want = this.ground(aim.x, aim.y)
      if (middle && want) {
        place.x += middle.x - want.x
        place.z += middle.z - want.z
      }
      place.reach = THREE.MathUtils.clamp(place.reach * Math.max((highX - lowX) / 2 / free.x, (highY - lowY) / 2 / free.y), 8, 90)
    }
    this.home = place
    Object.assign(this.goal, place)
    if (jump) Object.assign(this.now, place)
    this.put(this.now)
  }

  drag(dx: number, dz: number): void {
    // Zoomed all the way out there is nothing further to see.
    const loose = Math.max(0, 1 - this.goal.reach / this.home.reach)
    const clamp = (value: number, middle: number, half: number) => THREE.MathUtils.clamp(value, middle - half * loose - 0.6, middle + half * loose + 0.6)
    this.goal.x = this.now.x = clamp(this.goal.x + dx, this.home.x, WIDE * 0.75)
    this.goal.z = this.now.z = clamp(this.goal.z + dz, this.home.z, HIGH * 0.75)
    this.put(this.now)
  }
  /** Pushes along the screen: right and down, in screen heights. */
  push(right: number, down: number): void {
    const far = this.goal.reach * 0.7
    const [s, c] = [Math.sin(this.goal.turn), Math.cos(this.goal.turn)]
    const [x, z] = [this.now.x, this.now.z]
    this.drag((right * c + down * s) * far, (-right * s + down * c) * far)
    Object.assign(this.now, { x, z })
  }
  zoom(by: number): void {
    this.goal.reach = THREE.MathUtils.clamp(this.goal.reach * by, this.home.reach * 0.4, this.home.reach)
    this.drag(0, 0)
  }
  shake(by: number): void {
    this.shaking = Math.min(0.6, this.shaking + by)
  }

  update(dt: number): void {
    if (this.cruise) {
      this.drift += dt
      const near = this.upright ? 17 : 15.5
      // With the house just right of the middle, where the box has nothing printed on it.
      Object.assign(this.goal, { x: this.peak.x - (this.upright ? 1.5 : 3.6) + Math.sin(this.drift * 0.07) * 0.8, z: this.upright ? 1 : 0.5, reach: near, turn: Math.sin(this.drift * 0.09) * 0.16, tilt: 0.2 + Math.sin(this.drift * 0.05) * 0.03 })
    }
    const k = 1 - Math.exp(-dt * (this.cruise ? 1.6 : 7))
    for (const key of ['x', 'z', 'reach', 'turn', 'tilt'] as const) this.now[key] += (this.goal[key] - this.now[key]) * k
    this.shaking *= Math.exp(-dt * 6)
    this.put(this.now)
    if (this.shaking < 0.01) return
    this.camera.position.x += (Math.random() - 0.5) * this.shaking * 0.5
    this.camera.position.y += (Math.random() - 0.5) * this.shaking * 0.5
    this.camera.updateMatrixWorld()
  }

  /** Which way it looks along the ground. */
  ahead(into: THREE.Vector2): THREE.Vector2 {
    return into.set(-Math.sin(this.now.turn), -Math.cos(this.now.turn))
  }

  private put({ x, z, reach, turn, tilt }: Place): void {
    this.camera.position.set(x + Math.sin(turn) * Math.cos(tilt) * reach, Math.sin(tilt) * reach, z + Math.cos(turn) * Math.cos(tilt) * reach)
    this.camera.lookAt(x, this.cruise ? 1.6 : 0, z)
    this.camera.updateMatrixWorld()
  }

  /** Where on the plane at this height a point of the screen (-1 to 1) falls. */
  ground(sx: number, sy: number, high = 0): THREE.Vector3 | null {
    const { position } = this.camera
    const ray = new THREE.Vector3(sx, sy, 0.5).unproject(this.camera).sub(position)
    const t = (high - position.y) / ray.y
    return ray.y < -1e-4 && t > 0 ? position.clone().addScaledVector(ray, t) : null
  }
}
