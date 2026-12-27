import * as THREE from 'three'

/**
 * What the site's clips do not know: that somebody might have wings, and a tail.
 *
 * Lying is on the left side, so left alone one wing goes through the floor and
 * the other stands up like a sail. They are closed behind the back instead, the
 * lower one down on the ground and the upper one resting over it. Sitting on
 * the ground drops the hips, and would push the tail under it: it is lifted.
 *
 * The dragon has one wing a side and the butterfly two. Whoever has none has none.
 */
const UP = new THREE.Vector3(0, 1, 0)
const ACROSS = new THREE.Vector3(1, 0, 0)
export const TUCKS = {
  lie: { axis: UP, by: { wing1l: 66, forel: 47, hindl: 50, wing1r: -76, forer: -76, hindr: -72 } },
  floor: { axis: ACROSS, by: { tail1: 46 } },
} as const
export type Tucked = keyof typeof TUCKS

interface Joint {
  bone: THREE.Object3D
  when: Tucked
  /** As the bone it hangs on sees it. */
  axis: THREE.Vector3
  angle: number
  /** Where the clips had it, and what was made of that: a clip that holds still does not write again. */
  base: THREE.Quaternion
  wrote: THREE.Quaternion
}

export class Tuck {
  private all: Joint[] = []
  private by = new THREE.Quaternion()

  /** To be made while the body still stands the way it was modelled. */
  constructor(root: THREE.Object3D) {
    root.updateMatrixWorld(true)
    const [own, back] = [root.getWorldQuaternion(new THREE.Quaternion()), new THREE.Quaternion()]
    for (const [when, tuck] of Object.entries(TUCKS))
      for (const [name, angle] of Object.entries(tuck.by)) {
        const bone = root.getObjectByName(name)
        if (!bone?.parent) continue
        const axis = tuck.axis.clone().applyQuaternion(own).applyQuaternion(bone.parent.getWorldQuaternion(back).invert())
        this.all.push({ bone, when: when as Tucked, axis, angle: THREE.MathUtils.degToRad(angle), base: bone.quaternion.clone(), wrote: new THREE.Quaternion(0, 0, 0, 0) })
      }
  }

  /** After the clips have had their say. How far somebody is into each of these goes from zero to one. */
  pose(much: Record<Tucked, number>): void {
    for (const { bone, when, axis, angle, base, wrote } of this.all) {
      if (!bone.quaternion.equals(wrote)) base.copy(bone.quaternion)
      bone.quaternion.copy(base).premultiply(this.by.setFromAxisAngle(axis, angle * much[when]))
      wrote.copy(bone.quaternion)
    }
  }
}
