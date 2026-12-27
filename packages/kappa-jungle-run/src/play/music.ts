import type { RegionId } from '../course'
import type { Synth } from './synth'

/**
 * Hand drums, a shaker and a marimba, played a step at a time.
 *
 * The band runs with him: `quick` is how fast he is going, so the tune hurries
 * exactly when his legs do. Each part of the jungle has its own scale and its
 * own way through it.
 */
const TUNES: Record<RegionId, { root: number; scale: readonly number[]; line: readonly (number | null)[] }> = {
  morning: { root: 262, scale: [0, 2, 4, 7, 9], line: [0, null, 2, 4, null, 3, null, 2, 4, null, 5, null, 3, null, 2, null] },
  falls: { root: 294, scale: [0, 2, 5, 7, 9], line: [4, null, null, 3, null, 2, null, 0, 1, null, 2, null, 4, null, null, 5] },
  ruins: { root: 220, scale: [0, 3, 5, 7, 10], line: [0, null, 0, 3, null, 2, 1, null, 4, null, 3, null, 2, null, 1, null] },
  night: { root: 196, scale: [0, 3, 5, 8, 10], line: [5, null, null, null, 4, null, 2, null, null, 3, null, null, 1, null, 2, null] },
}
/** Low drum, high drum, shaker: how hard, sixteen to the bar. */
const LOW = [1, 0, 0, 0.5, 0, 0, 0.8, 0, 1, 0, 0, 0, 0.7, 0, 0.4, 0]
const HIGH = [0, 0, 0.6, 0, 1, 0, 0, 0.4, 0, 0, 0.7, 0, 1, 0, 0.3, 0.5]

export const pitch = (region: RegionId, degree: number): number => {
  const { root, scale } = TUNES[region]
  const octave = Math.floor(degree / scale.length)
  return root * 2 ** ((scale[degree - octave * scale.length] + octave * 12) / 12)
}

export function makeMusic(synth: Synth) {
  let step = 0
  let next = 0
  return {
    /** Told once a frame. Plays whatever has come due. */
    tick(dt: number, quick: number, region: RegionId): void {
      next -= dt
      if (next > 0) return
      const long = 60 / (104 + quick * 46) / 4
      next = Math.max(next + long, 0)
      const n = step % 16
      const bar = Math.floor(step / 16)
      step += 1
      if (LOW[n]) synth.tone({ type: 'sine', from: 128, to: 52, length: 0.2, level: 0.26 * LOW[n] })
      if (HIGH[n]) {
        synth.tone({ type: 'triangle', from: 330, to: 190, length: 0.09, level: 0.09 * HIGH[n] })
        synth.hiss(900, 1.4, 0.05, 0.05 * HIGH[n])
      }
      synth.hiss(6400, 1.2, 0.035, n % 4 === 2 ? 0.045 : 0.018)
      const note = TUNES[region].line[n]
      if (note !== null) {
        const hz = pitch(region, note + (bar % 4 === 3 ? 1 : 0))
        synth.tone({ type: 'sine', from: hz, length: 0.34, level: 0.075 })
        synth.tone({ type: 'sine', from: hz * 4, length: 0.06, level: 0.022 })
      }
      if (n === 0) synth.tone({ type: 'triangle', from: pitch(region, bar % 2 === 0 ? 0 : 3) / 4, length: long * 14, level: 0.09, cutoff: 420, attack: 0.03 })
    },
  }
}
