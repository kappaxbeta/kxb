import type { Row } from './wire'

/**
 * Where somebody else is, made smooth out of eight guesses a second.
 *
 * Packets are kept with the time they were *sent*, and played back a little
 * behind the newest, so there are nearly always two to go between. The delay
 * is measured against the least-late packet seen so far: one that took the
 * scenic route lands in its right place in the past instead of yanking the
 * body backwards.
 */

/** Seconds behind the newest news. One packet and a bit at eight a second. */
const BEHIND = 0.17
/** Past the last packet, keep going this long on its velocity before standing still. */
const COAST = 0.25

type Sample = { t: number; row: Row }

export type Replay = { samples: Sample[]; offset: number }

export const newReplay = (): Replay => ({ samples: [], offset: Infinity })

export function hear(replay: Replay, sent: number, heard: number, row: Row): void {
  const { samples } = replay
  const last = samples[samples.length - 1]
  if (last && sent <= last.t) {
    // A clock that ran backwards is somebody who reloaded; anything slightly old is just late.
    if (last.t - sent < 2) return
    samples.length = 0
    replay.offset = Infinity
  }
  replay.offset = Math.min(replay.offset, heard - sent)
  // Teleports (dying, a jump of a whole island) are not something to glide through.
  if (last && (last.row.alive !== row.alive || Math.hypot(last.row.x - row.x, last.row.z - row.z) > 9)) samples.length = 0
  samples.push({ t: sent, row })
  if (samples.length > 12) samples.shift()
}

export type Pose = Pick<Row, 'x' | 'y' | 'z' | 'yaw' | 'pitch' | 'vx' | 'vy' | 'vz' | 'grounded'>

export function poseAt(replay: Replay, heardNow: number): Pose | null {
  const { samples, offset } = replay
  if (samples.length === 0) return null
  const t = heardNow - offset - BEHIND
  const last = samples[samples.length - 1]
  if (t >= last.t) {
    const on = Math.min(COAST, t - last.t)
    const { row } = last
    return { ...row, x: row.x + row.vx * on, y: row.y + (row.grounded ? 0 : row.vy * on), z: row.z + row.vz * on }
  }
  if (t <= samples[0].t) return samples[0].row
  let at = samples.length - 2
  while (at > 0 && samples[at].t > t) at -= 1
  const a = samples[at]
  const b = samples[at + 1]
  const blend = (t - a.t) / (b.t - a.t)
  const mix = (from: number, to: number) => from + (to - from) * blend
  const turn = Math.atan2(Math.sin(b.row.yaw - a.row.yaw), Math.cos(b.row.yaw - a.row.yaw))
  return {
    x: mix(a.row.x, b.row.x),
    y: mix(a.row.y, b.row.y),
    z: mix(a.row.z, b.row.z),
    yaw: a.row.yaw + turn * blend,
    pitch: mix(a.row.pitch, b.row.pitch),
    vx: mix(a.row.vx, b.row.vx),
    vy: mix(a.row.vy, b.row.vy),
    vz: mix(a.row.vz, b.row.vz),
    grounded: b.row.grounded,
  }
}
