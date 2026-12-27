import type { Synth } from './synth'

/**
 * The tape in the deck: a synthwave loop, written a sixteenth at a time.
 *
 * Eight bars going round - bass in eighths, a gated snare on two and four, an
 * arpeggio that thins out and fills in - booked a little ahead of when it is
 * heard, because a timer in a page is never on the beat. On the last lap it
 * speeds up, as it must.
 */
const TEMPO = 112
const hz = (semitones: number) => 110 * 2 ** (semitones / 12)

/** A minor, F, C, G - then D minor, F, E minor, E - as root and chord, in semitones from A2. */
const BARS: { root: number; chord: number[] }[] = [
  { root: 0, chord: [12, 15, 19, 22] },
  { root: -4, chord: [8, 12, 15, 19] },
  { root: 3, chord: [15, 19, 22, 26] },
  { root: -2, chord: [10, 14, 17, 22] },
  { root: 5, chord: [17, 20, 24, 27] },
  { root: -4, chord: [8, 12, 15, 20] },
  { root: -5, chord: [7, 10, 14, 19] },
  { root: -5, chord: [7, 11, 14, 17] },
]
const RUN = [0, 1, 2, 3, 2, 1, 2, 3, 0, 2, 1, 3, 2, 3, 1, 2]

export function playMusic(synth: Synth) {
  const { context, band } = synth
  let step = 0
  let next = context.currentTime + 0.08
  let quick = 1
  let full = false

  const book = () => {
    // A tab that slept has missed the notes; they are gone, not owed.
    if (next < context.currentTime - 0.3) next = context.currentTime + 0.05
    while (next < context.currentTime + 0.22) {
      sixteenth(step, next)
      next += 60 / (TEMPO * quick) / 4
      step = (step + 1) % (16 * BARS.length * 2)
    }
  }
  const sixteenth = (at: number, when: number) => {
    const beat = at % 16
    const bar = Math.floor(at / 16)
    const { root, chord } = BARS[bar % BARS.length]
    const second = bar >= BARS.length
    if (beat % 2 === 0) {
      const octave = beat % 8 === 6 ? 12 : 0
      synth.tone({ type: 'sawtooth', from: hz(root - 12 + octave), long: 0.19, level: 0.15, cutoff: full ? 620 : 380, when, out: band })
    }
    if (beat === 0) {
      for (const note of chord) {
        for (const detune of [-8, 8]) synth.tone({ type: 'sawtooth', from: hz(note), long: 2.1, level: 0.014, swell: 0.3, cutoff: 1100, detune, when, out: band })
      }
    }
    if (!full) return
    if (beat % 4 === 0) synth.tone({ type: 'sine', from: 150, to: 42, long: 0.22, level: 0.42, when, out: band })
    if (beat % 8 === 4) {
      synth.hiss({ frequency: 1700, to: 900, q: 0.5, long: 0.26, level: 0.26, when, out: band })
      synth.tone({ type: 'triangle', from: 220, to: 120, long: 0.12, level: 0.14, when, out: band })
    }
    if (beat % 2 === 0) synth.hiss({ frequency: 8200, q: 1.4, long: beat % 4 === 2 ? 0.09 : 0.03, level: 0.05, when, out: band })
    if (second || beat % 4 !== 3) {
      synth.tone({ type: 'square', from: hz(chord[RUN[beat]] + 12), long: 0.13, level: second ? 0.022 : 0.014, cutoff: 2600, when, out: band })
    }
  }

  const timer = window.setInterval(book, 60)
  return {
    /** Only bass and chords on the cover; the whole band once the lights go out. */
    setFull: (on: boolean) => void (full = on),
    setQuick: (on: boolean) => void (quick = on ? 1.14 : 1),
    stop: () => window.clearInterval(timer),
  }
}
