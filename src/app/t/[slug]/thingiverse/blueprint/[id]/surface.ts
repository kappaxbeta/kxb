'use client'

import * as THREE from 'three'
import type { SurfaceAt } from '@/domain/thingiverse/sit-on-top'

const ray = new THREE.Raycaster()
const from = new THREE.Vector3()
const DOWN = new THREE.Vector3(0, -1, 0)
const box = new THREE.Box3()

/**
 * The top of whatever is drawn under (x, z), by casting a ray straight down.
 *
 * Down onto the drawn pieces rather than off the measured box, because the
 * box's top is the tallest part of the thing - a couch's backrest, a chair's
 * back - and "sit on top" means the cushion. The first thing the ray meets
 * from above is what a body put there would be standing on.
 *
 * `pieces` is the group holding the models and nothing else: the seat rings,
 * socket marks and the preview body are drawn beside it, so a second press
 * does not land a seat on the ring the first one drew. The stage has no
 * transform of its own, so world space here is the thing's own frame.
 */
export function surfaceUnder(pieces: THREE.Object3D): SurfaceAt {
  return (x, z) => {
    pieces.updateMatrixWorld(true)
    box.setFromObject(pieces)
    if (box.isEmpty()) return null

    from.set(x, box.max.y + 1, z)
    ray.set(from, DOWN)
    const hit = ray.intersectObject(pieces, true)[0]
    return hit ? hit.point.y : null
  }
}
