import type { AvatarClip } from '@/domain/lounge/avatars'

/**
 * Sitting down, for the bodies that can.
 *
 * The animals' pack is idle, walk, run and dance and nothing else, which is
 * why everything else in this studio is mimed with a lean. The rigged bodies
 * - the XP skins, `pack/Name` - borrow the shared `Rig_Medium` clips, and that
 * pack *does* sit: on the floor and on a chair, each as three clips, going
 * down, staying there and getting up again. So a seat is a real clip on a
 * skin and nothing at all on an animal; there is no honest way to fold a fox.
 *
 * Two seats rather than one, because they are two pictures. A floor sit puts
 * the hips on the ground and reads anywhere; a chair sit leaves them at seat
 * height with the feet planted, and reads only with something under it - put
 * a chair prop there. The body's origin stays on the floor in both, so neither
 * needs a height to be keyed.
 *
 * Its own file because it is its own vocabulary: the studio's clips are the
 * lounge's four plus these. The live room learned them too, for blueprints a
 * body sits on - see `@/domain/lounge/body-clips` - and a peep asked to play
 * one there stands in its idle, by `standIn`, exactly as it does here.
 */

export type Seat = 'floor' | 'chair'

/** The six seat clips: where each seat goes down, stays, and gets up. */
export type SeatClip = 'sit' | 'sit-down' | 'sit-up' | 'chair' | 'chair-down' | 'chair-up'

/** Every clip a studio body can be asked for. The lounge's four, and the seats. */
export type StudioClip = AvatarClip | SeatClip

export const SEAT_CLIPS: readonly SeatClip[] = [
  'sit',
  'sit-down',
  'sit-up',
  'chair',
  'chair-down',
  'chair-up',
]

/**
 * How long each clip is in the pack, in seconds.
 *
 * Read off `Rig_Medium_Simulation.glb` rather than measured at runtime, so the
 * sampler stays a pure function that a bun test can run without a loader. The
 * two holds loop; the transitions are clamped short of their end, because the
 * mixer loops every clip and the frame after a stand-up would otherwise be the
 * first frame of sitting down.
 */
export const SEAT_CLIP_LENGTH: Record<SeatClip, number> = {
  sit: 4,
  'sit-down': 1,
  'sit-up': 1.13,
  chair: 3.6,
  'chair-down': 0.8,
  'chair-up': 0.8,
}

export const isSeatClip = (clip: string): clip is SeatClip =>
  (SEAT_CLIPS as readonly string[]).includes(clip)

/** The lounge clip an animal plays instead, since its pack has no seat. */
export const standIn = (clip: StudioClip): AvatarClip => (isSeatClip(clip) ? 'idle' : clip)

const EDGE = 0.001

/**
 * Which seat clip is on screen, and how far into it, during a sit beat.
 *
 * Down at the start, up at the end, held in between - so a beat is a whole
 * sit, not a body snapping onto the floor. A beat too short for both halves
 * shares what it has between them rather than overlapping them, which reads as
 * a quick dip rather than as two clips fighting.
 */
export function seatedAt(
  beat: { t: number; duration: number; chair: boolean },
  t: number,
): { clip: SeatClip; time: number } {
  const [down, hold, up]: [SeatClip, SeatClip, SeatClip] = beat.chair
    ? ['chair-down', 'chair', 'chair-up']
    : ['sit-down', 'sit', 'sit-up']
  const elapsed = Math.max(0, t - beat.t)
  const half = beat.duration / 2
  const going = Math.min(SEAT_CLIP_LENGTH[down], half)
  const rising = Math.min(SEAT_CLIP_LENGTH[up], half)

  if (elapsed < going) {
    // Shortened from the front when the beat is brief, so it still lands seated.
    return { clip: down, time: SEAT_CLIP_LENGTH[down] - going + elapsed }
  }
  const left = beat.duration - elapsed
  if (left < rising) {
    return {
      clip: up,
      time: Math.min(SEAT_CLIP_LENGTH[up] - EDGE, rising - left),
    }
  }
  return { clip: hold, time: elapsed - going }
}
