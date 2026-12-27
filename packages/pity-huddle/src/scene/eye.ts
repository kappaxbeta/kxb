import * as THREE from 'three'

/**
 * The camera. The room fits on the screen whole, so in play it does one thing:
 * finds the place from which all of it can be seen between whatever the screens
 * have put at the edges. On the cover it comes down low and drifts.
 */
type Place = { x: number; z: number; reach: number; turn: number; tilt: number }
/** Shares of the screen that something else is standing in. */
export type Margins = { top: number; bottom: number; left: number; right: number }

const LENS = 30
/** Steep, so that nobody stands behind somebody. */
const STEEP = 1.04

export class Eye {
  readonly camera = new THREE.PerspectiveCamera(LENS, 1, 0.5, 1400)
  readonly now: Place = { x: 0, z: 0, reach: 20, turn: 0, tilt: 1 }
  private goal: Place = { ...this.now }
  private margins: Margins = { top: 0, bottom: 0, left: 0, right: 0 }
  private edges: THREE.Vector3[] = []
  private calm = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  private drift = 0
  cruise = true

  size(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height)
    this.camera.updateProjectionMatrix()
    this.settle()
  }
  give(margins: Margins): void {
    if (JSON.stringify(margins) === JSON.stringify(this.margins)) return
    this.margins = margins
    this.settle()
  }
  /** How big the room is, in tiles. */
  frame(wide: number, high: number): void {
    const [x, z] = [wide / 2 + 0.35, high / 2 + 0.35]
    this.edges = [[-x, 0, z], [x, 0, z], [-x, 0, -z], [x, 0, -z], [-x, 0.8, -z + 0.8], [x, 0.8, -z + 0.8]].map(([a, b, c]) => new THREE.Vector3(a, b, c))
    this.settle()
  }

  settle(jump = false): void {
    if (this.cruise || this.edges.length === 0) return
    const { top, bottom, left, right } = this.margins
    const place: Place = { x: 0, z: 0, reach: 20, turn: 0, tilt: STEEP }
    const free = { x: Math.max(0.2, 1 - left - right), y: Math.max(0.2, 1 - top - bottom) }
    const corner = new THREE.Vector3()
    for (let round = 0; round < 14; round += 1) {
      this.put(place)
      let [lowX, highX, lowY, highY] = [9, -9, 9, -9]
      for (const edge of this.edges) {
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
      place.reach = THREE.MathUtils.clamp(place.reach * Math.max((highX - lowX) / 2 / free.x, (highY - lowY) / 2 / free.y), 7, 80)
    }
    this.goal = place
    if (jump) Object.assign(this.now, place)
    this.put(this.now)
  }

  update(dt: number): void {
    if (this.cruise) {
      if (!this.calm) this.drift += dt
      const upright = this.camera.aspect < 0.9
      Object.assign(this.goal, { x: upright ? -0.5 : -1.9, z: upright ? 0.4 : 0.3, reach: upright ? 27 : 15.5, turn: 0.34 + Math.sin(this.drift * 0.15) * 0.18, tilt: 0.5 + Math.sin(this.drift * 0.09) * 0.03 })
    }
    const k = 1 - Math.exp(-dt * (this.cruise ? 1.8 : 6))
    for (const key of ['x', 'z', 'reach', 'turn', 'tilt'] as const) this.now[key] += (this.goal[key] - this.now[key]) * k
    this.put(this.now)
  }

  private put({ x, z, reach, turn, tilt }: Place): void {
    this.camera.position.set(x + Math.sin(turn) * Math.cos(tilt) * reach, Math.sin(tilt) * reach, z + Math.cos(turn) * Math.cos(tilt) * reach)
    this.camera.lookAt(x, this.cruise ? 0.6 : 0, z)
    this.camera.updateMatrixWorld()
  }

  /** Where on the floor a point of the screen (-1 to 1) falls. */
  private ground(sx: number, sy: number): THREE.Vector3 | null {
    const { position } = this.camera
    const ray = new THREE.Vector3(sx, sy, 0.5).unproject(this.camera).sub(position)
    const t = -position.y / ray.y
    return ray.y < -1e-4 && t > 0 ? position.clone().addScaledVector(ray, t) : null
  }
}
