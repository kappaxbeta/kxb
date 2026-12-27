import type { GameEvent } from './game'
import { SPECIES } from './species'
import { creak, makeSynth, OPEN, surf } from './synth'

/**
 * What the game sounds like: a slow tape of a mall that is under water now.
 *
 * The music is the heartbeat. Every beat the rules count plays a bass note
 * and every fourth a soft major-seventh chord, four chords going round, so
 * the tune hurries exactly when the line does. Go down and the whole mix goes
 * dull, the way it does with your ears under in a bath. Over it: a ratchet
 * for the reel, a creak for a line about to go, a little tune per fish that
 * is longer for a bigger one, and for a snapped line a pity "wah-wah".
 */
export interface Sound {
  play(e: GameEvent): void
  /** The noises that last: how tight the line is, and how deep we are listening. */
  sustain(tension: number, depth: number): void
  /** One tooth of the reel, coming in or being taken out. */
  click(taking: boolean): void
  unlock(): void
  setMuted(muted: boolean): void
  dispose(): void
}

const hz = (semitones: number) => 110 * 2 ** (semitones / 12)

/** D, C sharp minor, B minor, A, all with their sevenths, counted from A. */
const CHORDS = [
  [-7, 0, 5, 9, 12],
  [-8, -1, 4, 7, 11],
  [-10, 2, 5, 9, 12],
  [-12, 0, 4, 7, 11],
] as const
const BEATS = 4
/** The top line, one note a bar or none: a saxophone remembered by a triangle wave. */
const TUNE = [17, null, 16, 12, null, 14, null, 9] as const

export function makeSound(): Sound {
  const synth = makeSynth()
  const { tone, hiss } = synth
  const sea = synth.hold(surf)
  const line = synth.hold(creak)
  const run = (notes: readonly number[], type: OscillatorType, length: number, level: number, gap: number, cutoff?: number) =>
    notes.forEach((n, i) => tone({ type, from: hz(n), length, level, delay: i * gap, cutoff }))

  return {
    unlock: synth.unlock,
    setMuted: synth.setMuted,
    dispose: synth.dispose,
    sustain(tension, depth) {
      sea.level(depth > 0 ? 0.03 : 0.055)
      line.level(tension > 0.6 ? (tension - 0.6) * 0.5 : 0)
      synth.muffle(depth <= 0 ? OPEN : Math.max(900, 4200 - depth * 6))
    },
    click(taking) {
      tone({ type: 'square', from: taking ? 1500 : 2300, to: taking ? 700 : 1300, length: 0.025, level: taking ? 0.03 : 0.018 })
    },
    play(e) {
      switch (e.type) {
        case 'beat': {
          const bar = Math.floor(e.beat / BEATS)
          const chord = CHORDS[bar % CHORDS.length]
          const at = e.beat % BEATS
          // No lower than this: an octave down a phone's speaker simply does not say it.
          const low = hz(chord[0] + (at === 3 ? 12 : 0))
          tone({ type: 'sawtooth', from: low, length: 0.34, level: 0.075, cutoff: 340 + e.urgency * 700 })
          tone({ type: 'sine', from: low, length: 0.4, level: 0.12 })
          if (at === 0) {
            for (const n of chord.slice(1)) {
              for (const detune of [-8, 8]) {
                tone({ type: 'triangle', from: hz(n + 12), length: 2.7, level: 0.024, attack: 0.4, cutoff: 1500, detune })
              }
            }
          }
          if (at === 1) {
            const note = TUNE[bar % TUNE.length]
            if (note !== null) tone({ type: 'triangle', from: hz(note + 11.6), to: hz(note + 12), length: 1.5, level: 0.04, attack: 0.06, cutoff: 2200 })
          }
          if (at === 2) hiss(1700, 0.7, 0.18, 0.04)
          break
        }
        case 'cast':
          hiss(900 + e.power * 900, 1.2, 0.35, 0.12)
          tone({ type: 'sine', from: 260, to: 900, length: 0.3, level: 0.04 })
          break
        case 'splash':
          hiss(e.big ? 1300 : 2100, 0.6, e.big ? 0.6 : 0.28, e.big ? 0.24 : 0.12)
          tone({ type: 'sine', from: 500, to: 140, length: 0.16, level: 0.07 })
          break
        case 'jump':
          tone({ type: 'sine', from: 320, to: 980, length: 0.22, level: 0.07 })
          break
        case 'bite':
          tone({ type: 'square', from: 700, to: 1050, length: 0.07, level: 0.06 })
          tone({ type: 'square', from: 1050, to: 1400, length: 0.09, level: 0.06, delay: 0.08 })
          break
        case 'warn':
          // The one sound that must never be missed: high, twice, and dry.
          tone({ type: 'square', from: 1760, length: 0.06, level: 0.05 })
          tone({ type: 'square', from: 1760, length: 0.06, level: 0.05, delay: 0.1 })
          break
        case 'sting':
          tone({ type: 'sawtooth', from: 1900, to: 90, length: 0.26, level: 0.07 })
          break
        case 'landed': {
          const notes = [12, 16, 19, 23, 24, 28, 31, 35].slice(0, 2 + Math.min(6, Math.ceil(SPECIES[e.kind].points / 110)))
          run(notes, 'triangle', 0.2, 0.08, 0.07, 3200)
          break
        }
        case 'enough':
          run([24, 28, 31, 36], 'sine', 0.3, 0.07, 0.1)
          break
        case 'snap':
          tone({ type: 'sawtooth', from: 2400, to: 60, length: 0.18, level: 0.12 })
          hiss(2600, 0.8, 0.3, 0.2)
          // Then the pity: two sad notes, "wah-wah".
          tone({ type: 'triangle', from: hz(10), to: hz(9), length: 0.32, level: 0.08, delay: 0.5, cutoff: 1400 })
          tone({ type: 'triangle', from: hz(8), to: hz(4), length: 0.6, level: 0.08, delay: 0.85, cutoff: 1400 })
          break
        case 'slip':
          tone({ type: 'sine', from: 700, to: 260, length: 0.4, level: 0.07 })
          break
        case 'late':
          run([19, 19], 'square', 0.12, 0.05, 0.2, 1800)
          break
        case 'cleared':
          run([5, 9, 12, 16, 17, 21, 24, 28], 'square', 0.18, 0.035, 0.08, 2600)
          break
        case 'short':
          run([12, 11, 7, 4], 'triangle', 0.36, 0.08, 0.24, 1300)
          break
        case 'over':
          run([9, 5, 2, -3], 'triangle', 0.5, 0.08, 0.32, 1200)
          break
      }
    },
  }
}
