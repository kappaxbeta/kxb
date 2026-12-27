import * as THREE from 'three'
import type { Session } from '../net'
import type { Car, Cue, Race } from '../race'
import type { Course, Spot } from '../track'

/**
 * What the pictures share: the race being looked at, who the camera is with,
 * and how hard things have been shaking.
 *
 * There can be two sessions. Behind the cover a demo goes round by itself, so
 * there is always something happening on the course being chosen; the real one
 * takes over when it has a race in it.
 */
export type Stage = {
  session: Session
  demo: Session | null
  /** At the wheel, rather than looking on from the cover. */
  driving: boolean
  cues: readonly Cue[]
  shake: number
  sting: number
  /** Glancing over your shoulder. */
  back: boolean
}

export const newStage = (session: Session, demo: Session | null = null): Stage => ({
  session,
  demo,
  driving: false,
  cues: [],
  shake: 0,
  sting: 0,
  back: false,
})

/** The session worth watching right now. */
export const shown = (stage: Stage): Session => {
  const { session, demo, driving } = stage
  if (driving || !demo) return session
  return session.race.phase === 'race' || session.race.phase === 'count' ? session : demo
}

/** A picture: something in the scene that looks at the finished instant once a frame. */
export type Piece = {
  object: THREE.Object3D
  update?(stage: Stage, race: Race, dt: number, camera: THREE.PerspectiveCamera): void
  dispose(): void
}
export type MakePiece = (course: Course) => Piece

/** Frees everything under an object. */
export function scrap(object: THREE.Object3D): void {
  object.traverse((one) => {
    const mesh = one as Partial<THREE.Mesh>
    mesh.geometry?.dispose()
    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []
    for (const material of materials) {
      ;(material as THREE.SpriteMaterial).map?.dispose()
      material.dispose()
    }
  })
}

const RIGHT = new THREE.Vector3()
const LIFT = new THREE.Vector3()
const FRONT = new THREE.Vector3()

/** Stands something on the road facing along it. Models are built nose toward +z, wheels on y = 0. */
export function stand(into: THREE.Matrix4, spot: Spot, nose = 0, size = 1): THREE.Matrix4 {
  FRONT.set(...spot.ahead).multiplyScalar(Math.cos(nose)).addScaledVector(RIGHT.set(...spot.right), Math.sin(nose))
  LIFT.set(...spot.up)
  // Forward cross up is right, so for +z forward and +y up the model's own +x is the driver's left.
  RIGHT.crossVectors(LIFT, FRONT)
  into.makeBasis(RIGHT.multiplyScalar(size), LIFT.multiplyScalar(size), FRONT.multiplyScalar(size))
  return into.setPosition(spot.at[0], spot.at[1], spot.at[2])
}

export const visibleCars = (race: Race): Car[] => [...race.cars.values()].filter((car) => car.known)
