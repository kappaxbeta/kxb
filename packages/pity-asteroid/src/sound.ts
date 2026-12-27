import type { GameEvent } from './game'
import { makeSynth, rumble, warble } from './synth'

/**
 * What the game sounds like: a slow tape of a mall nobody goes to any more.
 *
 * The music is the heartbeat. Every beat the rules count plays a bass note,
 * and every fourth one a soft major-seventh chord swells over it, four chords
 * going round - so the tune is exactly as nervous as the wave is thin. Over
 * it: a dropping blip per shot, a crunch per rock (deeper for bigger), the
 * saucer's warble, and for a lost ship a long fall and then the pity
 * "wah-wah".
 */
export interface Sound {
  play(e: GameEvent): void
  /** The noises that last: how hard the engine burns, and whether a saucer is about. */
  sustain(thrust: number, saucer: boolean): void
  unlock(): void
  setMuted(muted: boolean): void
  dispose(): void
}

const hz = (semitones: number) => 110 * 2 ** (semitones / 12)

/** F, E minor, D minor, C, all with their sevenths, counted from A. */
const CHORDS = [
  [-4, 3, 7, 12],
  [-5, 2, 7, 10],
  [-7, 0, 5, 8],
  [-9, 3, 7, 10],
] as const
const BEATS = 4

export function makeSound(): Sound {
  const synth = makeSynth()
  const { tone, hiss } = synth
  const engine = synth.hold(rumble)
  const ufo = synth.hold(warble)
  const run = (notes: number[], type: OscillatorType, length: number, level: number, gap: number, cutoff?: number) =>
    notes.forEach((n, i) => tone({ type, from: hz(n), length, level, delay: i * gap, cutoff }))

  return {
    unlock: synth.unlock,
    setMuted: synth.setMuted,
    dispose: synth.dispose,
    sustain(thrust, saucer) {
      engine.level(thrust * 0.22)
      ufo.level(saucer ? 0.028 : 0)
    },
    play(e) {
      switch (e.type) {
        case 'beat': {
          const chord = CHORDS[Math.floor(e.beat / BEATS) % CHORDS.length]
          const at = e.beat % BEATS
          // No lower than this: an octave down is 40Hz, which a phone's speaker simply does not say.
          const low = hz(chord[0] + (at === 3 ? 12 : 0))
          tone({ type: 'sawtooth', from: low, length: 0.28, level: 0.11, cutoff: 380 + e.urgency * 700 })
          tone({ type: 'sine', from: low, length: 0.3, level: 0.14 })
          if (at === 0) {
            for (const n of chord) {
              for (const detune of [-7, 7]) {
                tone({ type: 'triangle', from: hz(n + 12), length: 2.6, level: 0.03, attack: 0.35, cutoff: 1500, detune })
              }
            }
          }
          if (at === 2) hiss(1700, 0.7, 0.16, 0.05)
          break
        }
        case 'fire':
          tone({ type: 'square', from: 1250, to: 240, length: 0.11, level: 0.035 })
          break
        case 'break':
          hiss([3000, 1700, 800][e.size - 1], 0.9, 0.12 + e.size * 0.1, 0.16 + e.size * 0.05)
          tone({ type: 'triangle', from: 420 / e.size, to: 60, length: 0.1 + e.size * 0.08, level: 0.1 })
          break
        case 'saucer-fire':
          tone({ type: 'sine', from: 700, to: 1100, length: 0.09, level: 0.04 })
          break
        case 'saucer-hit':
          hiss(2000, 0.8, 0.5, 0.24)
          if (e.points) run([12, 15, 19, 24], 'triangle', 0.16, 0.07, 0.06)
          break
        case 'warp':
          tone({ type: 'sine', from: 160, to: 1900, length: 0.22, level: 0.09 })
          tone({ type: 'sine', from: 1900, to: 300, length: 0.26, level: 0.06, delay: 0.16 })
          break
        case 'pop':
          tone({ type: 'sine', from: 500, to: 1800, length: 0.12, level: 0.12 })
          break
        case 'lost':
          hiss(1100, 0.6, 1.2, 0.36)
          tone({ type: 'sawtooth', from: 300, to: 36, length: 1.1, level: 0.09, cutoff: 1200 })
          // Then the pity: two sad notes, "wah-wah".
          tone({ type: 'triangle', from: hz(10), to: hz(9), length: 0.32, level: 0.08, delay: 0.8, cutoff: 1400 })
          tone({ type: 'triangle', from: hz(8), to: hz(4), length: 0.6, level: 0.08, delay: 1.15, cutoff: 1400 })
          break
        case 'cleared':
          run([3, 7, 10, 14, 15, 19, 22, 27], 'square', 0.14, 0.035, 0.07, 2600)
          break
        case 'spare':
          run([24, 31, 36], 'sine', 0.25, 0.08, 0.09)
          break
        case 'over':
          run([7, 3, 0, -5], 'triangle', 0.4, 0.08, 0.3, 1200)
          break
      }
    },
  }
}
