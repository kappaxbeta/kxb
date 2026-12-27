import type { Synth } from './synth'

/**
 * The tape: the same slow tune on every floor, a third lower on each, and with
 * more going on in it the fewer hearts you have.
 */
const TEMPO = 78
const hz = (semitones: number) => 110 * 2 ** (semitones / 12)
/** Dbmaj9, Cm7, Fm9, Ebm7 and back - root and chord, in semitones from A2. */
const BARS: [number, number[]][] = [
  [-8, [8, 11, 15, 18]],
  [-9, [6, 10, 13, 18]],
  [-4, [11, 15, 18, 22]],
  [-6, [9, 13, 16, 20]],
  [-8, [8, 11, 15, 20]],
  [-1, [11, 14, 18, 21]],
  [-3, [9, 13, 16, 21]],
  [-9, [6, 10, 14, 15]],
]
const DOWN = [0, -3, -5] as const
const HARP = [0, 2, 1, 3, 2, 3, 1, 2]

export function playMusic(synth: Synth) {
  const { context, band } = synth
  let at = 0
  let next = context.currentTime + 0.1
  let floor = 0
  let danger = 0

  const eighth = (index: number, when: number) => {
    const beat = index % 8
    const [root, chord] = BARS[Math.floor(index / 8) % BARS.length]
    const low = DOWN[floor] ?? 0
    const out = band
    if (beat === 0) for (const note of chord) for (const detune of [-10, 7]) synth.tone({ type: 'triangle', from: hz(note + low) * 1.006, to: hz(note + low), long: 2.6, level: 0.022, swell: 0.12, cutoff: 1300, detune, when, out })
    if (beat === 0 || beat === 3 || beat === 5) synth.tone({ type: 'sine', from: hz(root + low + (beat === 5 ? 7 : 0)), long: 0.5, level: 0.13, when, out })
    if (Math.floor(index / 32) % 2 === 1 || danger > 0.6) synth.tone({ type: 'square', from: hz(chord[HARP[beat]] + low + 12), long: 0.3, level: 0.011 + danger * 0.006, cutoff: 1900, when, out })
    if (beat === 4) synth.hiss({ frequency: 1700, to: 1100, q: 0.5, long: 0.2, level: 0.07, when, out })
    if (danger > 0.3) synth.hiss({ frequency: 7600, q: 1.8, long: 0.04, level: 0.014 + danger * 0.014, when, out })
    if (beat === 0 || (danger > 0.6 && beat % 2 === 0)) synth.tone({ type: 'sine', from: 100, to: 42, long: 0.24, level: 0.15 + danger * 0.1, when, out })
  }
  const timer = window.setInterval(() => {
    // A tab that slept has missed the notes; they are gone, not owed.
    if (next < context.currentTime - 0.3) next = context.currentTime + 0.05
    while (next < context.currentTime + 0.25) {
      eighth(at, next)
      next += (60 / TEMPO) * (at % 2 === 0 ? 0.55 : 0.45)
      at += 1
    }
  }, 70)
  return {
    mood(which: number, much: number) {
      floor = which
      danger = much
    },
    stop: () => window.clearInterval(timer),
  }
}
