import type { Synth } from './synth'

/**
 * The tape in the citadel's deck: slow, because a city is watched for an hour
 * and not for three laps. Pads and a bass that breathes; drums come in when
 * somebody has landed, and leave when they do.
 */
const TEMPO = 84
const hz = (semitones: number) => 110 * 2 ** (semitones / 12)
/** F, G, A minor, A minor, F, G, E minor, C, as root and chord in semitones from A2. */
const BARS: [number, number[]][] = [
  [-4, [8, 12, 15, 19]],
  [-2, [10, 14, 17, 21]],
  [0, [12, 15, 19, 22]],
  [0, [12, 15, 19, 24]],
  [-4, [8, 12, 15, 20]],
  [-2, [10, 14, 17, 22]],
  [-5, [7, 10, 14, 19]],
  [3, [7, 10, 15, 19]],
]
const RUN = [0, 2, 1, 3, 2, 1, 3, 0]

export function playMusic(synth: Synth) {
  const { context, band } = synth
  let at = 0
  let next = context.currentTime + 0.1
  let fight = false

  const eighth = (index: number, when: number) => {
    const beat = index % 8
    const [root, chord] = BARS[Math.floor(index / 8) % BARS.length]
    const round = Math.floor(index / 64) % 3
    if (beat === 0) for (const note of chord) for (const detune of [-7, 7]) synth.tone({ type: 'sawtooth', from: hz(note), long: 2.9, level: 0.011, swell: 0.7, cutoff: 900, detune, when, out: band })
    if (beat % 2 === 0 || fight) synth.tone({ type: 'sawtooth', from: hz(root - 12 + (beat === 6 ? 12 : 0)), long: 0.3, level: 0.1, cutoff: fight ? 560 : 320, when, out: band })
    if (round > 0 || fight) synth.tone({ type: 'triangle', from: hz(chord[RUN[beat]] + (round === 2 ? 24 : 12)), long: 0.34, level: 0.022, when, out: band })
    if (!fight) return
    if (beat % 4 === 0) synth.tone({ type: 'sine', from: 140, to: 42, long: 0.2, level: 0.36, when, out: band })
    if (beat % 4 === 2) synth.hiss({ frequency: 1700, to: 900, q: 0.5, long: 0.22, level: 0.2, when, out: band })
    synth.hiss({ frequency: 8200, q: 1.4, long: 0.04, level: 0.035, when, out: band })
  }
  const timer = window.setInterval(() => {
    // A tab that slept has missed the notes; they are gone, not owed.
    if (next < context.currentTime - 0.3) next = context.currentTime + 0.05
    while (next < context.currentTime + 0.25) {
      eighth(at, next)
      next += 60 / (TEMPO * (fight ? 1.18 : 1)) / 2
      at += 1
    }
  }, 70)
  return { setFight: (on: boolean) => void (fight = on), stop: () => window.clearInterval(timer) }
}
