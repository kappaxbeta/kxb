import type { Synth } from './synth'

/**
 * The tape: something from a mall, played a little too slowly.
 *
 * Major sevenths, a bass that slides, brushes. It gains a drum when the road is
 * full and a high line after four, when the sky starts to go pink.
 */
const TEMPO = 92
const hz = (semitones: number) => 110 * 2 ** (semitones / 12)
/** Fmaj7, Em7, Dm9, Cmaj7, Bbmaj7, Am7, Gm9, C9 - root and chord, in semitones from A2. */
const BARS: [number, number[]][] = [
  [-4, [12, 15, 19, 20]],
  [-5, [10, 14, 17, 19]],
  [-7, [8, 12, 15, 19]],
  [-9, [7, 10, 14, 15]],
  [-11, [5, 8, 12, 17]],
  [-12, [7, 10, 12, 15]],
  [-14, [5, 8, 13, 12]],
  [-9, [7, 10, 13, 17]],
]
const LINE = [3, 2, 1, 2, 3, 1, 0, 1]

export function playMusic(synth: Synth) {
  const { context, band } = synth
  let at = 0
  let next = context.currentTime + 0.1
  let busy = 0
  let dawn = 0

  const eighth = (index: number, when: number) => {
    const beat = index % 8
    const [root, chord] = BARS[Math.floor(index / 8) % BARS.length]
    const out = band
    if (beat === 0 || beat === 5) for (const note of chord) for (const detune of [-9, 6]) synth.tone({ type: 'triangle', from: hz(note) * 1.004, to: hz(note), long: beat === 0 ? 1.7 : 1.1, level: 0.024, swell: 0.04, cutoff: 1500 + dawn * 1500, detune, when, out })
    if (beat === 0 || beat === 3 || beat === 6) synth.tone({ type: 'sawtooth', from: hz(root + (beat === 6 ? 7 : 0)) * 0.97, to: hz(root + (beat === 6 ? 7 : 0)), long: 0.42, level: 0.13, cutoff: 380, when, out })
    if (beat === 2 || beat === 6) synth.hiss({ frequency: 1900, to: 1300, q: 0.5, long: 0.16, level: 0.09 + busy * 0.07, when, out })
    synth.hiss({ frequency: 8600, q: 1.6, long: beat % 2 ? 0.07 : 0.03, level: 0.02, when, out })
    if (beat === 0 || beat === 4 || (busy > 0.5 && beat === 7)) synth.tone({ type: 'sine', from: 120, to: 44, long: 0.22, level: 0.2 + busy * 0.14, when, out })
    if (Math.floor(index / 64) % 2 === 1 || dawn > 0.6) synth.tone({ type: 'square', from: hz(chord[LINE[beat]] + 12), long: 0.26, level: 0.013 + dawn * 0.008, cutoff: 2600, when, out })
  }
  const timer = window.setInterval(() => {
    // A tab that slept has missed the notes; they are gone, not owed.
    if (next < context.currentTime - 0.3) next = context.currentTime + 0.05
    while (next < context.currentTime + 0.25) {
      eighth(at, next)
      // Swung, or it would be a ringtone.
      next += (60 / TEMPO) * (at % 2 === 0 ? 0.56 : 0.44)
      at += 1
    }
  }, 70)
  return {
    mood(crowd: number, morning: number) {
      busy = Math.min(1, crowd / 12)
      dawn = morning
    },
    stop: () => window.clearInterval(timer),
  }
}
