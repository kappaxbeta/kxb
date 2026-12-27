import type * as THREE from 'three'
import type { Cue } from '../rules'
import type { Session } from '../net'

/**
 * What every picture is handed, every frame.
 *
 * The session, what has just happened in it, and the few feelings that belong
 * to the camera rather than to the match: how hard it is shaking, how far the
 * gun has kicked. One object, filled in once a frame by ./scene before
 * anything draws, so every picture is of the same instant.
 */

export type Stage = {
  session: Session
  /** Whether we are looking out of our own eyes, or at the island from the cover. */
  eyes: boolean
  /** Everything that happened this frame, already ordered. */
  cues: Cue[]
  /** 0 to 1, and falling. Shakes the camera by its square. */
  trauma: number
  /** 0 to 1, and falling: how far the gun is back in the hand. */
  kick: number
  /** 0 to 1, and falling: how much the edges of the picture hurt. */
  sting: number
  zoom: number
}

export const newStage = (session: Session): Stage => ({
  session,
  eyes: false,
  cues: [],
  trauma: 0,
  kick: 0,
  sting: 0,
  zoom: 0,
})

/** One picture: something in the scene, what it does each frame, and how it is put away. */
export type Piece = {
  object: THREE.Object3D
  update?(stage: Stage, dt: number, camera: THREE.PerspectiveCamera): void
  dispose(): void
}

/** Frees everything under an object that holds memory on the graphics card. */
export function free(object: THREE.Object3D): void {
  object.traverse((child) => {
    const mesh = child as Partial<THREE.Mesh>
    mesh.geometry?.dispose()
    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []
    for (const material of materials) material.dispose()
  })
}
