import type { PlaybackFrame } from '@kxb/api'
import { sceneAt, type ShotSpec } from '@/domain/studio/shot'

/**
 * A shot, sampled into the frames a phone plays - `sceneAt`, run at a fixed
 * rate. See `packages/api/src/contract/playback.ts` for why the phone is sent
 * frames rather than the rules.
 *
 * Its own file because two routes sample: a saved scene, and the working copy
 * an editor is holding. Two copies of this loop would round differently the
 * first time somebody touched one.
 */

/** The rate a phone gets when it does not say. Smooth once interpolated. */
const DEFAULT_FPS = 20
const MIN_FPS = 5
const MAX_FPS = 30
/**
 * The most frames one answer carries. A two-minute scene - the longest a shot
 * may be - comes down at ten a second rather than twenty, which interpolation
 * hides and a phone's memory notices.
 */
const MAX_FRAMES = 1200

const mm = (value: number) => Math.round(value * 1000) / 1000
const tenth = (value: number) => Math.round(value * 10) / 10

export function playbackFrames(
  shot: ShotSpec,
  wish?: number,
): { fps: number; frames: PlaybackFrame[] } {
  const wished = typeof wish === 'number' && Number.isFinite(wish) && wish > 0 ? wish : DEFAULT_FPS
  const ceiling = Math.max(1, Math.floor(MAX_FRAMES / Math.max(shot.duration, 0.5)))
  const fps = Math.max(1, Math.min(Math.round(Math.min(Math.max(wished, MIN_FPS), MAX_FPS)), ceiling))

  // `+ 1` so the last frame lands on the end itself: a timeline that stopped
  // one step short would never show the pose the author ended on.
  const count = Math.floor(shot.duration * fps) + 1
  const frames: PlaybackFrame[] = []
  for (let index = 0; index < count; index++) {
    const at = sceneAt(shot, Math.min(index / fps, shot.duration))
    frames.push({
      camera: {
        position: [mm(at.camera.position[0]), mm(at.camera.position[1]), mm(at.camera.position[2])],
        target: [mm(at.camera.target[0]), mm(at.camera.target[1]), mm(at.camera.target[2])],
        fov: tenth(at.camera.fov),
      },
      peeps: at.peeps.map((peep) => ({
        x: mm(peep.x),
        y: mm(peep.y),
        z: mm(peep.z),
        rotation: tenth(peep.rotation),
        tilt: tenth(peep.tilt),
        scale: mm(peep.scale),
        clip: peep.clip,
        say: peep.say,
        emote: peep.emote,
      })),
      blocks: at.blocks.map((block) => ({
        x: mm(block.x),
        top: mm(block.top),
        z: mm(block.z),
        rotation: tenth(block.rotation),
        scale: mm(block.scale),
      })),
    })
  }
  return { fps, frames }
}
