import * as THREE from 'three'
import type { Vec } from '../world'
import { THINGS, tintOf } from './palette'
import { free, type Piece } from './stage'

/**
 * The line a shot leaves.
 *
 * It tells you two things you badly want to know: that you missed, and where
 * the one that hit you came from. The blaster's is a short dash that races
 * along the line; the rail's is the whole line at once, fat, and slow to go.
 */

const MOST = 90
const UP = new THREE.Vector3(0, 0, 1)

type Streak = { from: THREE.Vector3; way: THREE.Vector3; long: number; age: number; lasts: number; wide: number; ink: THREE.Color; whole: boolean }

export function makeTracers(): Piece {
  const geometry = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5)
  const material = new THREE.MeshBasicMaterial({
    toneMapped: false,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const object = new THREE.InstancedMesh(geometry, material, MOST)
  object.frustumCulled = false
  object.count = 0
  let streaks: Streak[] = []
  const at = new THREE.Object3D()
  const ink = new THREE.Color()
  object.setColorAt(0, ink)

  const lay = (from: THREE.Vector3, end: Vec, hex: string, wide: number, lasts: number, whole: boolean) => {
    const way = new THREE.Vector3(end.x, end.y, end.z).sub(from)
    const long = way.length()
    if (long < 0.8) return
    streaks.push({ from, way: way.divideScalar(long), long, age: 0, lasts, wide, ink: new THREE.Color(hex), whole })
    if (streaks.length > MOST) streaks.shift()
  }

  return {
    object,
    update(stage, dt, camera) {
      const { match, me, playing } = stage.session
      for (const cue of stage.cues) {
        if (cue.type !== 'shot') continue
        const own = playing && cue.by === me.id
        const hex = cue.strong ? THINGS.overdrive : cue.weapon === 'blaster' ? tintOf(cue.by, own) : THINGS[cue.weapon]
        const from = new THREE.Vector3(cue.from.x, cue.from.y - 0.36, cue.from.z)
        if (own && stage.eyes) {
          // From the muzzle in your hand rather than from between your eyes, where it would be a dot.
          from.set(0.17, -0.15, -0.85).applyQuaternion(camera.quaternion).add(camera.position)
        } else {
          const shooter = match.fighters.get(cue.by)
          if (shooter) from.add(new THREE.Vector3(0.3 * Math.cos(shooter.yaw), 0, -0.3 * Math.sin(shooter.yaw)))
        }
        const rail = cue.weapon === 'rail'
        for (const end of cue.ends) lay(from.clone(), end, hex, rail ? 0.075 : 0.035, rail ? 0.7 : 0.11, rail)
      }
      streaks = streaks.filter((streak) => (streak.age += dt) < streak.lasts)
      streaks.forEach((streak, index) => {
        const t = streak.age / streak.lasts
        const start = streak.whole ? 0 : streak.long * t * 0.85
        const long = streak.whole ? streak.long : Math.min(streak.long - start, 7)
        at.position.copy(streak.from).addScaledVector(streak.way, start)
        at.quaternion.setFromUnitVectors(UP, streak.way)
        const wide = streak.wide * (streak.whole ? 1 + t * 1.8 : 1)
        at.scale.set(wide, wide, long)
        at.updateMatrix()
        object.setMatrixAt(index, at.matrix)
        object.setColorAt(index, ink.copy(streak.ink).multiplyScalar(2.1 * (1 - t) ** 1.5))
      })
      object.count = streaks.length
      object.instanceMatrix.needsUpdate = true
      if (object.instanceColor) object.instanceColor.needsUpdate = true
    },
    dispose: () => {
      free(object)
      object.dispose()
    },
  }
}
