import type { Pose } from './wire'

/**
 * Where somebody else is, made smooth out of eight guesses a second.
 *
 * Packets are kept with the time they were *sent*, and played back a little
 * behind the newest, so there are nearly always two to go between. The delay is
 * measured against the least-late packet so far: one that took the scenic route
 * lands in its place in the past instead of yanking the body backwards.
 */
const BEHIND = 0.17

type Sample = { t: number; pose: Pose }
export type Replay = { samples: Sample[]; offset: number }
export const newReplay = (): Replay => ({ samples: [], offset: Infinity })

export function hear(replay: Replay, sent: number, heard: number, pose: Pose): void {
  const { samples } = replay
  const last = samples[samples.length - 1]
  if (last && sent <= last.t) {
    // A clock that ran backwards is somebody who reloaded; anything slightly old is just late.
    if (last.t - sent < 2) return
    samples.length = 0
    replay.offset = Infinity
  }
  replay.offset = Math.min(replay.offset, heard - sent)
  // Not something to glide through: a new night, or a walk to the door that just ended.
  if (last && Math.abs(last.pose.x - pose.x) + Math.abs(last.pose.y - pose.y) > 4) samples.length = 0
  samples.push({ t: sent, pose })
  if (samples.length > 10) samples.shift()
}

export function poseAt({ samples, offset }: Replay, now: number): Pose | null {
  if (samples.length === 0) return null
  const t = now - offset - BEHIND
  const last = samples[samples.length - 1]
  if (t >= last.t) return last.pose
  if (t <= samples[0].t) return samples[0].pose
  let at = samples.length - 2
  while (at > 0 && samples[at].t > t) at -= 1
  const [a, b] = [samples[at], samples[at + 1]]
  const blend = (t - a.t) / (b.t - a.t)
  return { ...b.pose, x: a.pose.x + (b.pose.x - a.pose.x) * blend, y: a.pose.y + (b.pose.y - a.pose.y) * blend }
}
