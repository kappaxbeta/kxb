import { hz, type Synth } from './synth'

/**
 * The tune: what a lift plays when it has started to believe in itself.
 *
 * Four soft ninth chords going round at a walking pace, a bass under them and
 * a brush on the off beat. One beat is asked for at a time, so there is
 * nothing to unschedule when the sound goes off or the page goes away.
 */
const BEAT = 720
/** D minor, G, C, A minor, each with a seventh and a ninth, counted from A. */
const CHORDS = [
  [-7, 8, 12, 15, 19],
  [-2, 8, 12, 14, 17],
  [-9, 7, 10, 14, 17],
  [-12, 7, 10, 12, 15],
] as const
/** A lead that mostly keeps quiet: which chord note, on which of the sixteen beats. */
const LEAD: Record<number, number> = { 2: 4, 3: 3, 7: 2, 9: 4, 10: 3, 11: 4, 14: 2 }

export function startMusic(synth: Synth): () => void {
  let beat = 0
  const timer = window.setInterval(() => {
    if (document.hidden) return
    const chord = CHORDS[Math.floor(beat / 4) % CHORDS.length]
    const at = beat % 4
    if (at === 0) {
      for (const note of chord.slice(1)) {
        for (const detune of [-6, 6]) {
          synth.tone({ type: 'triangle', from: hz(note), length: 3.2, level: 0.02, attack: 0.5, cutoff: 1300, detune })
        }
      }
    }
    if (at === 0 || at === 2) synth.tone({ type: 'sine', from: hz(chord[0] + (at ? 12 : 0)), length: 0.7, level: 0.1, attack: 0.02 })
    if (at % 2 === 1) synth.hiss(5200, 0.8, 0.12, 0.018)
    const lead = LEAD[beat % 16]
    if (lead !== undefined) synth.tone({ type: 'sine', from: hz(chord[lead] + 12), length: 0.9, level: 0.035, attack: 0.03, delay: 0.01 })
    beat++
  }, BEAT)
  return () => window.clearInterval(timer)
}
