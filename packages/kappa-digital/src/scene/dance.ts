import * as THREE from 'three'

/**
 * Dancing. The site's clips have none, so these are done by hand, on top of
 * whatever the body is doing: every joint is turned by so much around an axis
 * of the dancer, not of the bone, and all of it is a function of the beat.
 */
export const DANCES = ['TWO-STEP', 'HANDS UP', 'ROBOT'] as const
const X = new THREE.Vector3(1, 0, 0)
const Y = new THREE.Vector3(0, 1, 0)
const Z = new THREE.Vector3(0, 0, 1)
const PARTS = ['hips', 'spine', 'chest', 'head', 'upperarml', 'lowerarml', 'upperarmr', 'lowerarmr', 'upperlegl', 'lowerlegl', 'upperlegr', 'lowerlegr'] as const
type Part = (typeof PARTS)[number]

export class Dancer {
  private bones: Partial<Record<Part, THREE.Object3D>> = {}
  private own = new THREE.Quaternion()
  private parent = new THREE.Quaternion()
  private by = new THREE.Quaternion()
  /** How far off the spot, off the ground and round it the whole body is at this moment. */
  readonly off = { x: 0, y: 0, yaw: 0 }

  constructor(private root: THREE.Object3D) {
    for (const part of PARTS) this.bones[part] = root.getObjectByName(part)
  }

  private turn(part: Part, axis: THREE.Vector3, angle: number): void {
    const bone = this.bones[part]
    if (!bone?.parent || !angle) return
    this.root.updateWorldMatrix(true, false)
    this.root.getWorldQuaternion(this.own)
    bone.parent.updateWorldMatrix(true, false)
    // What the parent looks like from the dancer.
    bone.parent.getWorldQuaternion(this.parent).premultiply(this.own.invert())
    this.by.setFromAxisAngle(axis, angle).multiply(this.parent).premultiply(this.parent.invert())
    bone.quaternion.premultiply(this.by)
  }

  /** `much` goes from zero to one as somebody gets into it. */
  pose(style: number, beat: number, much: number): void {
    const { off } = this
    const bar = beat % 8
    // Down on the beat, up between two.
    const bounce = Math.abs(Math.sin(beat * Math.PI))
    const side = Math.sin(beat * Math.PI * 0.5)
    const quick = Math.sin(beat * Math.PI)
    const turn = (part: Part, axis: THREE.Vector3, angle: number) => this.turn(part, axis, angle * much)
    off.x = off.yaw = 0
    off.y = bounce * 0.05 * much
    if (style === 0) {
      off.x = side * 0.16 * much
      turn('hips', Z, -side * 0.14)
      turn('spine', Y, side * 0.35)
      turn('head', X, 0.16 * (1 - bounce))
      turn('upperlegl', X, -Math.max(0, side) * 0.55)
      turn('lowerlegl', X, Math.max(0, side) * 0.8)
      turn('upperlegr', X, -Math.max(0, -side) * 0.55)
      turn('lowerlegr', X, Math.max(0, -side) * 0.8)
      turn('upperarml', X, -0.7 - quick * 0.5)
      turn('lowerarml', X, -1.1)
      turn('upperarmr', X, -0.7 + quick * 0.5)
      turn('lowerarmr', X, -1.1)
    } else if (style === 1) {
      // Once round in every eight, as if by accident.
      off.yaw = (bar > 6 ? ((bar - 6) / 2) ** 2 * (3 - bar + 6) * 0.5 : 0) * Math.PI * 2 * much
      off.y = bounce * 0.12 * much
      turn('hips', Z, -side * 0.1)
      turn('chest', Z, side * 0.2)
      turn('head', Z, -side * 0.2)
      turn('upperarml', Z, 2.5 + side * 0.35)
      turn('upperarmr', Z, -2.5 + side * 0.35)
      turn('lowerarml', Z, 0.35 * quick)
      turn('lowerarmr', Z, 0.35 * quick)
    } else {
      // Everything happens at once, and then nothing does.
      const step = Math.floor(beat) + Math.min(1, (beat % 1) * 7)
      const jerk = (rate: number) => Math.sign(Math.sin((Math.floor(step * rate) + 0.5) * Math.PI))
      const [a, b] = [jerk(1), jerk(0.5)]
      off.y = 0
      off.yaw = b * 0.35 * much
      turn('spine', Y, a * 0.3)
      turn('head', Y, -a * 0.5)
      turn('upperarml', Z, 1.5)
      turn('lowerarml', X, a > 0 ? -1.5 : 1.5)
      turn('upperarmr', Z, -1.5)
      turn('lowerarmr', X, a > 0 ? 1.5 : -1.5)
      turn('upperlegl', X, a > 0 ? -0.3 : 0)
      turn('lowerlegl', X, a > 0 ? 0.5 : 0)
      turn('upperlegr', X, a > 0 ? 0 : -0.3)
      turn('lowerlegr', X, a > 0 ? 0 : 0.5)
    }
  }
}
