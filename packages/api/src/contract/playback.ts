/**
 * A scene, played: its timeline sampled into frames the phone can step through.
 *
 * ---------------------------------------------------------------------------
 * Why frames, and not the rules
 * ---------------------------------------------------------------------------
 * On the web, motion is one pure function - `sceneAt(shot, t)` in
 * `src/domain/studio/shot.ts` - that reduces a shot to a still at any instant:
 * walk paths, derived clips and facing, jump arcs, emote windows, camera
 * splines, keyed tracks. Playback, scrubbing and capture all just move `t`.
 *
 * The phone cannot run that function without holding a copy of it, and a copy
 * of the motion rules inside an installed build is exactly the thing this
 * package exists to prevent: the day the studio learns a new verb, every phone
 * still on the old build would play the scene wrongly, and nobody would be told.
 * So the server runs `sceneAt` and sends what it said, at a fixed rate. The
 * phone interpolates between neighbours and is never asked to decide anything.
 *
 * ---------------------------------------------------------------------------
 * What a frame carries, and what it leaves out
 * ---------------------------------------------------------------------------
 * Only what moves. The ground, the set, block models and avatars are in the
 * document the stage was built from (`SceneDocumentResponse`), and a frame is
 * applied *over* that stage by index: `peeps[i]` is the i-th member of the
 * cast, `blocks[i]` the i-th block, in document order - the same order
 * `sceneAt` keeps.
 *
 * Numbers are rounded to millimetres and tenths of a degree before they travel.
 * A two-minute scene at twenty frames a second is 2,400 frames; unrounded
 * floats would make that the largest response this API sends, for precision no
 * screen can show.
 */

export type PlaybackVec3 = [number, number, number]

/** One body at one instant. */
export interface PlaybackPeep {
  x: number
  /** Height above the ground, in blocks - non-zero mid-jump. */
  y: number
  z: number
  /** Turn about Y, in degrees. */
  rotation: number
  /** Lean forward, in degrees - how a kick or a hit is mimed. */
  tilt: number
  scale: number
  /** `idle`, `walk`, `run` or `dance` - a clip name every peep carries. */
  clip: string
  /** The line this body is saying right now, or null. */
  say: string | null
  /** Index into the emote sheet, or null. */
  emote: number | null
}

/** One placed block at one instant - props can be keyed to move. */
export interface PlaybackBlock {
  x: number
  /** Height of the top face. */
  top: number
  z: number
  rotation: number
  scale: number
}

export interface PlaybackFrame {
  camera: { position: PlaybackVec3; target: PlaybackVec3; fov: number }
  peeps: PlaybackPeep[]
  blocks: PlaybackBlock[]
}

export interface ScenePlaybackResponse {
  /** Seconds. The last frame is at `duration`, not one step before it. */
  duration: number
  /** Frames per second the timeline was sampled at - frame `i` is at `i / fps`. */
  fps: number
  frames: PlaybackFrame[]
  /** The stamp of the document these frames were cut from. */
  version: string
}

/**
 * Frames for a document that is not saved yet - the editor's preview.
 *
 * The same sampler, run over the working copy the phone is holding, so a beat
 * just added can be watched before it is kept. The document is parsed first,
 * exactly as a save would parse it, so what plays is what saving would store.
 * Nothing is written.
 */
export interface PreviewPlayback {
  document: unknown
  fps?: number
}
