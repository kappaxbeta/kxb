import type * as THREE from 'three'
import type { Cue, Run } from '../run'
import type { Daylight } from './light'

/**
 * One instant, as the pictures are told about it.
 *
 * `s`, `x` and `y` are where he is *between* two steps of the rules: at
 * sixteen metres a second, drawing the last step instead would shake the whole
 * jungle by a hand's width every other frame.
 */
export interface View {
  run: Run
  s: number
  x: number
  y: number
  dt: number
  time: number
  cues: readonly Cue[]
  aura: THREE.Color
  day: Daylight
  camera: THREE.PerspectiveCamera
  /** Standing on the porch being looked at, rather than running. */
  posing: boolean
}

/** Something in the scene that looks at the instant once a frame. */
export interface Piece {
  object: THREE.Object3D
  update(view: View): void
  dispose(): void
}
