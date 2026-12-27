import * as THREE from 'three'

/** Where the picture is taken from. Always from the south, so that every door and every sunset is in it. */
export interface Aim {
  x: number
  y: number
  z: number
  /** How far away, and how steeply down, in radians. */
  reach: number
  tilt: number
  /** This many metres have to fit across, however narrow the screen. */
  wide?: number
}
export class Eye {
  private shake = 0
  /** As far back as it takes to get everything in that has to be in. */
  private fits = 0
  private shaken = 0
  readonly camera = new THREE.PerspectiveCamera(42, 1, 0.3, 160)
  private now: Aim = { x: 0, y: 0, z: 0, reach: 11, tilt: 0.45 }
  private aspect = 1

  size(wide: number, high: number): void {
    this.aspect = wide / high
    this.camera.aspect = this.aspect
    // Upright, a phone would see one tree at a time.
    this.camera.fov = this.aspect < 0.8 ? 52 : 42
    this.camera.updateProjectionMatrix()
  }

  jolt(much: number): void {
    this.shake = Math.min(1, Math.max(this.shake, much))
  }
  update(aim: Aim, dt: number, snap: boolean): void {
    const ease = (rate: number) => (snap ? 1 : 1 - Math.exp(-dt * rate))
    this.now.x += (aim.x - this.now.x) * ease(7)
    this.now.z += (aim.z - this.now.z) * ease(7)
    this.now.y += (aim.y - this.now.y) * ease(4)
    const need = aim.wide ? aim.wide / 2 / (Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.aspect) : 0
    this.fits += (need - this.fits) * ease(2.6)
    this.now.reach += (aim.reach - this.now.reach) * ease(2.6)
    this.now.tilt += (aim.tilt - this.now.tilt) * ease(2.6)
    const reach = Math.max(this.now.reach * (this.aspect < 0.8 ? 1.12 : 1), this.fits)
    this.camera.position.set(this.now.x, this.now.y + Math.sin(this.now.tilt) * reach, this.now.z + Math.cos(this.now.tilt) * reach)
    // A blow lands. Two slow sines and not noise: it rocks, it does not rattle.
    this.shake = Math.max(0, this.shake - dt * 2.8)
    this.shaken += dt
    const rock = this.shake ** 2 * 0.13
    this.camera.position.x += Math.sin(this.shaken * 47) * rock
    this.camera.position.y += Math.sin(this.shaken * 39 + 1) * rock * 0.7
    this.camera.lookAt(this.now.x, this.now.y, this.now.z)
    this.camera.updateMatrixWorld()
  }

  /** Where the ground ends, in heights of the picture from its middle. */
  horizon(curve: number, hereZ: number): number {
    // The world sinks from under the player and not from under the eye, which stands back a little.
    const back = Math.max(0, this.camera.position.z - hereZ)
    const high = Math.max(0.2, this.camera.position.y + 0.42)
    const slope = 2 * (Math.sqrt(curve * curve * back * back + curve * high) - curve * back)
    return Math.tan(this.now.tilt - Math.atan(slope)) / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))
  }
}
