import * as THREE from 'three'
import { ROOM_DEEP, ROOM_WIDE } from '../village'
import { bend, bentPoint, CURVE, hole, SIDE } from './bend'
import type { View } from './view'

/**
 * The camera, and with it the globe.
 *
 * It looks down at you from the south and never turns, so north is always up
 * the screen and the stick always means what it says. The world is rolled round
 * the very point it looks at; the two have to move together or the ground would
 * swim under your feet.
 */
const BACK = new THREE.Vector3(0, 6.3, 7.7)
/** On the cover: down low and close, with the horizon in the picture. */
const PORTRAIT = new THREE.Vector3(0.4, 1.2, 5)

export class Eye {
  readonly camera = new THREE.PerspectiveCamera(34, 1, 0.5, 200)
  private target = new THREE.Vector3()
  private from = new THREE.Vector3()
  private wish = new THREE.Vector3()
  private spot = new THREE.Vector3()
  private seen = new THREE.Vector3()
  private aspect = 1
  private fresh = true

  size(wide: number, tall: number): void {
    this.aspect = wide / tall
    this.camera.aspect = this.aspect
    this.camera.updateProjectionMatrix()
  }

  /** The next frame is somewhere else entirely: through a door. */
  cut(): void {
    this.fresh = true
  }

  update({ village, me, posing, dt }: View): void {
    const indoors = village.me.place !== 'village'
    // A tall screen sees less to either side, so it steps back.
    const narrow = Math.max(1, Math.min(1.5, 1.15 / this.aspect))
    let far: THREE.Vector3
    if (indoors) {
      this.wish.set(ROOM_WIDE / 2 + (me.x - ROOM_WIDE / 2) * 0.3, 0.7, ROOM_DEEP / 2 + (me.z - ROOM_DEEP / 2) * 0.35 - 0.3)
      far = this.from.set(0, 7.0, 8.2).multiplyScalar(Math.max(1, 1.5 / this.aspect))
    } else if (posing) {
      // The card is beside them on a wide screen and under them on a tall one, so they stand where it is not.
      const wide = this.aspect > 1.25
      this.wish.set(me.x - (wide ? 1.1 : 0), wide ? 0.62 : -0.75, me.z)
      far = this.from.copy(PORTRAIT).multiplyScalar(Math.min(1.6, narrow))
      far.x = PORTRAIT.x
    } else {
      // On a tall screen the bottom third is buttons, so it looks at the ground in front of you and you stand above them.
      this.wish.set(me.x, 0.6, me.z - 0.6 + (this.aspect < 0.8 ? 1.7 : 0))
      far = this.from.copy(BACK).multiplyScalar(narrow)
    }
    if (this.fresh) this.target.copy(this.wish)
    else this.target.lerp(this.wish, 1 - Math.exp(-dt * 7))
    this.fresh = false
    this.camera.position.copy(this.target).add(far)
    this.camera.lookAt(this.target)

    bend.uFocus.value.set(this.target.x, 0, this.target.z)
    bend.uCurve.value = indoors ? 0 : CURVE
    bend.uSide.value = indoors ? 0 : SIDE

    // Where you are on the screen once the world is bent, for the patch that keeps you in sight.
    this.camera.updateMatrixWorld()
    this.camera.matrixWorldInverse.copy(this.camera.matrixWorld).invert()
    const eyes = bentPoint(this.spot.set(me.x, 0.55 + me.high, me.z))
    const deep = -this.seen.copy(eyes).applyMatrix4(this.camera.matrixWorldInverse).z
    eyes.project(this.camera)
    hole.uHole.value.set(eyes.x, eyes.y, deep)
    // About one and a half of you tall, whatever shape the screen is.
    const tall = 1.0 / (deep * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)))
    hole.uHoleSize.value.set(tall / this.aspect, tall)
  }
}
