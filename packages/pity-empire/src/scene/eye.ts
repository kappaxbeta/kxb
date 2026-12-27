import * as THREE from 'three'

/**
 * The camera, as a person thinks of it: a spot on the ground, how far away it
 * is seen from, and from which side. Everything glides to where it was asked to
 * be, except while a finger holds the ground, when it has to stick to it.
 */
export type Frame = { near: number; far: number; edge: number; tilt: number }
export const FRAMES = {
  surface: { near: 9, far: 62, edge: 25, tilt: 0.92 },
  orbit: { near: 14, far: 74, edge: 24, tilt: 0.85 },
  galaxy: { near: 26, far: 150, edge: 50, tilt: 1.02 },
} as const satisfies Record<string, Frame>
export type Tab = keyof typeof FRAMES

type Place = { x: number; z: number; reach: number; turn: number; tilt: number }
const WIDE = 38

export class Eye {
  readonly camera = new THREE.PerspectiveCamera(WIDE, 1, 0.4, 2600)
  readonly now: Place = { x: 0, z: 0, reach: 30, turn: 0.35, tilt: 0.9 }
  readonly goal: Place = { x: 0, z: 0, reach: 30, turn: 0.35, tilt: 0.9 }
  private frame: Frame = FRAMES.surface
  private shaking = 0

  size(width: number, height: number): void {
    const aspect = width / Math.max(1, height)
    this.camera.aspect = aspect
    // A phone held up would see a slit; it gets a wider lens instead.
    this.camera.fov = aspect >= 1 ? WIDE : THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(WIDE / 2)) / Math.max(0.62, aspect)))
    this.camera.updateProjectionMatrix()
  }

  enter(tab: Tab, x = 0, z = 0, reach?: number): void {
    this.frame = FRAMES[tab]
    Object.assign(this.goal, { x, z, tilt: this.frame.tilt, reach: reach ?? (this.frame.near + this.frame.far) * 0.46 })
    // From a little further out, so that arriving looks like arriving.
    Object.assign(this.now, this.goal, { reach: this.goal.reach * 1.35 })
  }

  look(x: number, z: number): void {
    this.goal.x = x
    this.goal.z = z
  }

  /** Moves the ground by this much, now. */
  drag(dx: number, dz: number): void {
    const { edge } = this.frame
    this.goal.x = this.now.x = THREE.MathUtils.clamp(this.goal.x + dx, -edge, edge)
    this.goal.z = this.now.z = THREE.MathUtils.clamp(this.goal.z + dz, -edge, edge)
    this.place()
  }

  /** Pushes along the screen: right and down, in screen heights. */
  push(right: number, down: number): void {
    const far = this.goal.reach * 0.8
    const [s, c] = [Math.sin(this.goal.turn), Math.cos(this.goal.turn)]
    const { edge } = this.frame
    this.goal.x = THREE.MathUtils.clamp(this.goal.x + (right * c + down * s) * far, -edge, edge)
    this.goal.z = THREE.MathUtils.clamp(this.goal.z + (-right * s + down * c) * far, -edge, edge)
  }

  zoom(by: number): void {
    this.goal.reach = THREE.MathUtils.clamp(this.goal.reach * by, this.frame.near, this.frame.far)
  }
  spin(by: number): void {
    this.goal.turn += by
  }
  /** Turns now and not in a glide, because fingers are on the ground. */
  twist(by: number): void {
    this.goal.turn += by
    this.now.turn += by
    this.place()
  }
  shake(by: number): void {
    this.shaking = Math.min(0.6, this.shaking + by)
  }

  update(dt: number): void {
    const k = 1 - Math.exp(-dt * 9)
    for (const key of ['x', 'z', 'reach', 'turn', 'tilt'] as const) this.now[key] += (this.goal[key] - this.now[key]) * k
    this.shaking *= Math.exp(-dt * 6)
    this.place()
  }

  private place(): void {
    const { x, z, reach, turn, tilt } = this.now
    const wobble = this.shaking * 0.5
    this.camera.position.set(
      x + Math.sin(turn) * Math.cos(tilt) * reach + (Math.random() - 0.5) * wobble,
      Math.sin(tilt) * reach + (Math.random() - 0.5) * wobble,
      z + Math.cos(turn) * Math.cos(tilt) * reach,
    )
    this.camera.lookAt(x, 0, z)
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
