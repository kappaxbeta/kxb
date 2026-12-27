import * as THREE from 'three'
import type { View } from './view'

/** How far below the last ledge the eye will go looking for somewhere lower to stand. */
const HOLE = 2

/**
 * Where he is watched from.
 *
 * Behind and above while he runs, following the ground rather than every hop,
 * so a jump is something he does and not something the screen does. In front
 * and close while he is being chosen. Going from one to the other is only the
 * easing catching up.
 */
export class Eye {
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.1, 600)
  private at = new THREE.Vector3(0, 6, 8)
  private look = new THREE.Vector3()
  private floor = 3
  /** The last thing he stood on. It stays up there when he falls. */
  private ledge = 3
  private shake = 0
  /** How far behind him, which is all that ever eases along the course: he must not outrun it. */
  private away = 8
  private fresh = true
  private aspect = 1

  size(wide: number, tall: number): void {
    this.aspect = wide / tall
    this.camera.aspect = this.aspect
    this.camera.updateProjectionMatrix()
  }

  /** The next frame is a cut, not a move. */
  cut(): void {
    this.fresh = true
  }

  update({ run, s, x, y, dt, cues, posing, time }: View): void {
    for (const cue of cues) {
      if (cue.type === 'bump') this.shake = 0.5
      else if (cue.type === 'land' && cue.hard) this.shake = Math.max(this.shake, 0.22)
      else if (cue.type === 'rescue') this.shake = 0.35
    }
    this.shake *= Math.exp(-dt * 5)
    const upright = Math.max(0, 1 - this.aspect)
    const goal = new THREE.Vector3()
    const look = new THREE.Vector3()
    let fov: number
    if (posing) {
      // On a wide screen he stands to the right of the words; on a tall one, above them.
      const aside = this.aspect > 1.05 ? 1.15 : 0
      const away = 4.7 + upright * 2.6
      goal.set(x - aside + Math.sin(time * 0.25) * 0.25, y + 1.7, -s + away)
      look.set(x - aside, y + 0.95 - upright * 0.5, -s)
      fov = 46
    } else {
      // The ground he left or the ground he is over, not the top of the jump.
      if (run.ground || run.wall || this.fresh) this.ledge = y
      // Never down into a hole after him: from the ledge you see him drop, and see the aura bring him back up.
      const low = run.ground || run.wall ? y : run.lift ? Math.max(this.ledge - HOLE, y - 1.5) : Math.max(this.ledge - HOLE, Math.min(this.floor + 1.2, y))
      this.floor += (low - this.floor) * (1 - Math.exp(-dt * (low < this.floor ? 7 : 3.2)))
      if (this.fresh) this.floor = y
      const sunk = Math.min(5, Math.max(0, this.floor - y))
      const fast = (run.speed - 9) / 8.5
      // Out from the wall a little, or it would be a picture of a wall.
      goal.set(x * 0.72 - (run.wall ? run.wall.side * 1.7 : 0), this.floor + 4.1 + upright * 1.5, -s + 6.6 + upright * 2.6)
      look.set(x * 0.82, this.floor + 1.15 + upright * 0.3 - sunk * 0.8, -s - 7 + sunk * 0.8)
      fov = 58 + fast * 11 + upright * 8 + (run.lift ? 6 : 0)
    }
    const slowly = (rate: number) => (this.fresh ? 1 : 1 - Math.exp(-dt * rate))
    const ease = slowly(posing ? 5 : 9)
    this.at.x += (goal.x - this.at.x) * ease
    this.at.y += (goal.y - this.at.y) * ease
    this.away += (goal.z + s - this.away) * slowly(5)
    this.at.z = this.away - s
    this.look.x += (look.x - this.look.x) * ease
    this.look.y += (look.y - this.look.y) * ease
    this.look.z = look.z
    this.camera.fov += (fov - this.camera.fov) * slowly(4)
    this.fresh = false
    this.camera.updateProjectionMatrix()
    const rattle = (rate: number) => Math.sin(time * rate) * this.shake * 0.35
    this.camera.position.set(this.at.x + rattle(61), this.at.y + rattle(47), this.at.z)
    this.camera.lookAt(this.look.x, this.look.y, this.look.z)
    this.camera.rotateZ(posing ? 0 : -run.vx * 0.0035 + (run.wall ? run.wall.side * -0.06 : 0))
  }
}
