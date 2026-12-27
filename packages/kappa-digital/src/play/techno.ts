import { BPM } from '../village'
import { hz } from './music'
import type { Synth } from './synth'

/** What plays downstairs: a kick, a hat, a bass line that has been awake too long, and every so often a chord. */
interface Track {
  root: number
  /** Sixteenths: semitones over the root, or nothing. */
  bass: (number | null)[]
  stab: number[]
  /** Which sixteenths of two bars the chord falls on. */
  on: number[]
  type: OscillatorType
}
const _ = null
const TRACK: Track[] = [
  { root: -24, bass: [_, 0, 0, 0, _, 0, 0, 3, _, 0, 0, 0, _, 0, 7, 3], stab: [12, 15, 19], on: [6, 14, 22, 27], type: 'sawtooth' },
  { root: -26, bass: [_, _, 0, _, _, _, 0, _, _, _, 0, _, _, 12, 0, 10], stab: [11, 14, 18, 21], on: [3, 11, 16, 26], type: 'square' },
  { root: -23, bass: [0, 0, 12, 0, 3, 0, 0, 10, 0, 12, 0, 0, 15, 0, 3, 7], stab: [12, 19], on: [10, 20], type: 'sawtooth' },
]
const STEP = 60 / BPM / 4

export function playTechno(synth: Synth, which: number): () => void {
  const { root, bass, stab, on, type } = TRACK[which % TRACK.length]
  const { context } = synth
  // The same step at the same moment for everybody: counted on the wall clock, played on the sound card's.
  const lead = () => context.currentTime - Date.now() / 1000
  let next = Math.ceil(Date.now() / 1000 / STEP)

  const step = (index: number, when: number) => {
    const beat = index % 4
    const bar = Math.floor(index / 16)
    const part = bar % 16
    // Four bars in sixteen the floor falls away, so that it can come back.
    const falling = part >= 12
    const last = part === 15
    if (beat === 0 && !falling) {
      synth.tone({ type: 'sine', from: 165, to: 42, long: 0.3, level: 0.6, swell: 0.002, when })
      synth.hiss({ frequency: 2400, to: 600, long: 0.02, level: 0.1, when })
    }
    if (last && index % 16 >= 8) synth.hiss({ frequency: 1600 + (index % 16) * 160, q: 0.7, long: 0.06, level: 0.05 + (index % 16) * 0.008, when })
    if (beat === 2 && part >= 2) synth.hiss({ frequency: 9000, q: 0.6, long: 0.07, level: 0.09, when })
    if (part >= 6 && beat % 2 === 1) synth.hiss({ frequency: 10500, q: 0.8, long: 0.025, level: 0.035, when })
    if (index % 8 === 4 && !falling) {
      synth.hiss({ frequency: 1700, to: 1300, q: 0.7, long: 0.15, level: 0.16, when })
    }
    const note = bass[index % 16]
    // The filter opens over sixteen bars and shuts again. That is the whole trick.
    if (note !== null && !(falling && part < 14)) synth.tone({ type, from: hz(root + note), long: STEP * 1.1, level: 0.16, cutoff: 240 + (1 - Math.cos((part / 16) * Math.PI * 2)) * 900, when })
    if (part >= 4 && on.includes(index % 32)) for (const one of stab) synth.tone({ type: 'sawtooth', from: hz(root + 12 + one), long: falling ? 0.9 : 0.24, level: 0.035, cutoff: falling ? 2600 : 1500, when, far: true })
  }
  const timer = window.setInterval(() => {
    const now = Date.now() / 1000 / STEP
    if (next < now - 2) next = Math.ceil(now)
    for (; next < now + 0.25 / STEP; next += 1) step(next, Math.max(context.currentTime, next * STEP + lead()))
  }, 60)
  return () => window.clearInterval(timer)
}
