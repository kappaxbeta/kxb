import * as THREE from 'three'
import { EDGE } from './place'

/**
 * The camera. A room fits on the screen whole, so in play it does one thing:
 * finds the place from which all of it can be seen between whatever the screens
 * have put at the edges. On the cover it comes down low and drifts.
 */
type Place = { x: number; z: number; reach: number; turn: number; tilt: number }
/** Shares of the screen that something else is standing in. */
export type Room = { top: number; bottom: number; left: number; right: number }

const LENS = 30
/** The floor's corners, and the top of the wall at the back. */
const EDGES = ([[-1, 1, 0], [1, 1, 0], [-1, -1.02, 0.9], [1, -1.02, 0.9], [0, -1.05, 1.35]] as const).map(([x, z, y]) => new THREE.Vector3(x * (EDGE + 0.3), y, z * (EDGE + 0.3)))

export class Eye {
  readonly camera = new THREE.PerspectiveCamera(LENS, 1, 0.5, 1400)
  readonly now: Place = { x: 0, z: 0, reach: 20, turn: 0, tilt: 1 }
  private goal: Place = { x: 0, z: 0, reach: 20, turn: 0, tilt: 1 }
  private room: Room = { top: 0, bottom: 0, left: 0, right: 0 }
  private shaking = 0
  private calm = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  private drift = 0
  cruise = true

  size(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height)
    this.camera.updateProjectionMatrix()
    this.settle()
  }
  give(room: Room): void {
    if (JSON.stringify(room) === JSON.stringify(this.room)) return
    this.room = room
    this.settle()
  }

  settle(jump = false): void {
    if (this.cruise) return
    const { top, bottom, left, right } = this.room
    const place: Place = { x: 0, z: 0, reach: 22, turn: 0, tilt: 0.86 }
    const free = { x: Math.max(0.2, 1 - left - right), y: Math.max(0.2, 1 - top - bottom) }
    const corner = new THREE.Vector3()
    for (let round = 0; round < 14; round += 1) {
      this.put(place)
      let [lowX, highX, lowY, highY] = [9, -9, 9, -9]
      for (const edge of EDGES) {
        corner.copy(edge).project(this.camera)
        lowX = Math.min(lowX, corner.x)
        highX = Math.max(highX, corner.x)
        lowY = Math.min(lowY, corner.y)
        highY = Math.max(highY, corner.y)
      }
      const middle = this.ground((lowX + highX) / 2, (lowY + highY) / 2)
      const want = this.ground(left - right, bottom - top)
      if (middle && want) {
        place.x += middle.x - want.x
        place.z += middle.z - want.z
      }
      place.reach = THREE.MathUtils.clamp(place.reach * Math.max((highX - lowX) / 2 / free.x, (highY - lowY) / 2 / free.y), 8, 80)
    }
    this.goal = place
    if (jump) Object.assign(this.now, place)
    this.put(this.now)
  }

  shake(by: number): void {
    if (!this.calm) this.shaking = Math.min(0.6, this.shaking + by)
  }

  update(dt: number): void {
    if (this.cruise) {
      if (!this.calm) this.drift += dt
      const upright = this.camera.aspect < 0.9
      // A phone on its side has the ghosts' card on the right, so there everybody stands to the left of it.
      const x = upright ? 0.4 : this.camera.aspect > 1.95 ? 1.1 : -1.7
      Object.assign(this.goal, { x, z: upright ? 0 : 0.6, reach: upright ? 15 : 11, turn: Math.sin(this.drift * 0.13) * 0.16, tilt: 0.16 + Math.sin(this.drift * 0.08) * 0.02 })
    }
    const k = 1 - Math.exp(-dt * (this.cruise ? 1.8 : 6))
    for (const key of ['x', 'z', 'reach', 'turn', 'tilt'] as const) this.now[key] += (this.goal[key] - this.now[key]) * k
    this.shaking *= Math.exp(-dt * 7)
    this.put(this.now)
    if (this.shaking < 0.01) return
    this.camera.position.x += (Math.random() - 0.5) * this.shaking * 0.5
    this.camera.position.y += (Math.random() - 0.5) * this.shaking * 0.5
    this.camera.updateMatrixWorld()
  }

  private put({ x, z, reach, turn, tilt }: Place): void {
    this.camera.position.set(x + Math.sin(turn) * Math.cos(tilt) * reach, Math.sin(tilt) * reach, z + Math.cos(turn) * Math.cos(tilt) * reach)
    this.camera.lookAt(x, this.cruise ? 1.5 : 0, z)
    this.camera.updateMatrixWorld()
  }

  /** Where on the floor a point of the screen (-1 to 1) falls. */
  ground(sx: number, sy: number): THREE.Vector3 | null {
    const { position } = this.camera
    const ray = new THREE.Vector3(sx, sy, 0.5).unproject(this.camera).sub(position)
    const t = -position.y / ray.y
    return ray.y < -1e-4 && t > 0 ? position.clone().addScaledVector(ray, t) : null
  }
}
