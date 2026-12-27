import type { Synth } from './synth'

/**
 * A slow waltz for people standing about. It starts with next to nothing in it,
 * and every one of them who finds somebody brings an instrument.
 */
const TEMPO = 96
const hz = (semitones: number) => 110 * 2 ** (semitones / 12)
/** Root and chord, in semitones from A2: Fmaj9, Em7, Dm9, Cmaj7, Bbmaj7, Am7, Gm9, C13. */
const BARS: [number, number[]][] = [
  [-4, [12, 15, 19, 22]],
  [-5, [10, 14, 17, 22]],
  [-7, [12, 15, 19, 20]],
  [-9, [10, 14, 15, 19]],
  [-11, [12, 13, 17, 20]],
  [-12, [10, 15, 19, 22]],
  [-2, [12, 13, 17, 20]],
  [-9, [9, 13, 17, 19]],
]
const BELLS = [3, 1, 2, 0, 2, 1] as const

export function playMusic(synth: Synth) {
  const { context, band } = synth
  let at = 0
  let next = context.currentTime + 0.1
  let company = 0

  const eighth = (index: number, when: number) => {
    const beat = index % 6
    const bar = Math.floor(index / 6)
    const [root, chord] = BARS[bar % BARS.length]
    const out = band
    if (beat === 0) {
      for (const note of chord) for (const detune of [-9, 8]) synth.tone({ type: 'triangle', from: hz(note) * 1.005, to: hz(note), long: 2.1, level: 0.017, swell: 0.2, cutoff: 1200, detune, when, out })
      synth.tone({ type: 'sine', from: hz(root), long: 0.9, level: 0.13, when, out })
    }
    if (company > 0.3 && (beat === 2 || beat === 4)) for (const note of chord.slice(1)) synth.tone({ type: 'sawtooth', from: hz(note), long: 0.16, level: 0.01, cutoff: 1500, when, out })
    if (company > 0.3 && (beat === 2 || beat === 4)) synth.hiss({ frequency: 5200, q: 1.2, long: 0.07, level: 0.022, when, out })
    if (company > 0.55 || bar % 4 === 3) synth.tone({ type: 'sine', from: hz(chord[BELLS[beat]] + 24), long: 0.5, level: 0.014 + company * 0.01, when, out })
    if (company > 0.75 && beat === 0) synth.tone({ type: 'sine', from: 95, to: 44, long: 0.22, level: 0.14, when, out })
  }
  const timer = window.setInterval(() => {
    // A tab that slept has missed the notes; they are gone, not owed.
    if (next < context.currentTime - 0.3) next = context.currentTime + 0.05
    while (next < context.currentTime + 0.25) {
      eighth(at, next)
      next += 60 / TEMPO / 2
      at += 1
    }
  }, 70)
  return {
    /** How many of them are not alone, from 0 to 1. */
    company: (share: number) => void (company = share),
    stop: () => window.clearInterval(timer),
  }
}
