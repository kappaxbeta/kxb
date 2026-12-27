import type { Synth } from './synth'

/** The background music of a shopping centre that is not there any more: four wide chords, slowly, and somebody trying out an electric piano. */
const BEAT = 60 / 62
export const hz = (semitones: number) => 146.83 * 2 ** (semitones / 12)
/** Root and chord in semitones from D: D major nine, B minor nine, G major nine, A suspended. */
const BARS: [number, number[]][] = [
  [0, [4, 11, 14, 18]],
  [-3, [0, 7, 12, 16]],
  [-7, [-3, 4, 9, 14]],
  [-5, [0, 7, 9, 14]],
]
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16]

export function playMusic(synth: Synth): () => void {
  let at = 0
  let next = synth.context.currentTime + 0.1
  const beat = (index: number, when: number) => {
    const [root, chord] = BARS[Math.floor(index / 8) % BARS.length]
    const step = index % 8
    if (step === 0) {
      for (const note of chord) for (const detune of [-8, 7]) synth.tone({ type: 'sawtooth', from: hz(note), long: BEAT * 8.4, level: 0.0085, swell: 1.4, cutoff: 760, detune, when, band: true })
      synth.tone({ type: 'sine', from: hz(root - 12), long: BEAT * 5, level: 0.075, swell: 0.05, when, band: true })
    }
    if (step === 5) synth.tone({ type: 'sine', from: hz(root - 5), long: BEAT * 2, level: 0.05, swell: 0.04, when, band: true })
    // Not a tune. More the memory of one.
    if (Math.random() < 0.42) {
      const note = SCALE[Math.floor(Math.random() * SCALE.length)] + 12
      const late = when + (Math.random() < 0.3 ? BEAT / 2 : 0)
      synth.tone({ type: 'sine', from: hz(note), long: 1.9, level: 0.026, when: late, band: true })
      synth.tone({ type: 'triangle', from: hz(note + 12), long: 0.6, level: 0.007, when: late, band: true })
    }
  }
  const timer = window.setInterval(() => {
    // A tab that slept has missed the notes; they are gone, not owed.
    if (next < synth.context.currentTime - 0.3) next = synth.context.currentTime + 0.05
    while (next < synth.context.currentTime + 0.3) {
      beat(at, next)
      next += BEAT
      at += 1
    }
  }, 80)
  return () => window.clearInterval(timer)
}
