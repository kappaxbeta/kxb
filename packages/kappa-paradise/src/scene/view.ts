import type * as THREE from 'three'
import type { Cue, Offer, PlaceId, Village } from '../village'
import type { Stance } from './critter'
import type { Daylight } from './light'

/** Somebody in the picture who is not you. */
export interface Villager extends Stance {
  id: string
  place: PlaceId
  /** Something they do once, this frame: wave at you. */
  does?: 'wave' | 'cheer'
}

/** What there is to draw this frame: the village, and where everybody is between two steps of it. */
export interface Instant {
  village: Village
  me: Stance
  others: readonly Villager[]
  /** What the button would do, so the tile it would do it to can be marked. Nothing while a panel is open. */
  offer: Offer | null
  cues: readonly Cue[]
  /** On the cover: nobody is playing, somebody is choosing who to be. */
  posing: boolean
}

export interface View extends Instant {
  dt: number
  time: number
  day: Daylight
  camera: THREE.PerspectiveCamera
}

/** Something that is drawn. Told once a frame what there is, and when to clear up. */
export interface Piece {
  readonly object: THREE.Object3D
  update(view: View): void
  dispose(): void
}
