import type { Happening } from '../rules'
import { hz, type Synth } from './synth'

/**
 * What each thing that happens sounds like.
 *
 * The one worth hearing is losing. It starts as the usual sad two notes and
 * then goes on, up, into the nicest chord in the game, because something good
 * is about to be handed to you.
 */
export function sound({ tone, hiss }: Synth, what: Happening) {
  const run = (notes: number[], type: OscillatorType, length: number, level: number, gap: number, delay = 0) =>
    notes.forEach((n, i) => tone({ type, from: hz(n), length, level, delay: delay + i * gap }))
  switch (what.type) {
    case 'draw':
      return hiss(3800, 1.2, 0.09, 0.07)
    case 'shuffle':
      return [0, 0.05, 0.1, 0.15].forEach((delay) => hiss(3000, 1.4, 0.06, 0.06, delay))
    case 'play':
      hiss(2400, 0.9, 0.1, 0.1)
      return tone({ type: 'sine', from: 520, to: 780, length: 0.09, level: 0.05 })
    case 'hit': {
      if (what.stopped > 0) tone({ type: 'triangle', from: 1400, to: 900, length: 0.12, level: 0.05 })
      if (what.n <= 0) return
      const weight = Math.min(1, what.n / 24)
      hiss(what.who === 'them' ? 1500 : 700, 0.7, 0.14 + weight * 0.16, 0.14 + weight * 0.16)
      return tone({ type: 'triangle', from: what.who === 'them' ? 320 : 190, to: 60, length: 0.16 + weight * 0.12, level: 0.14 })
    }
    case 'guard':
      return run([19, 24], 'triangle', 0.16, 0.045, 0.04)
    case 'guilt':
      return tone({ type: 'sine', from: hz(15), to: hz(10), length: 0.34, level: 0.06 })
    case 'static':
    case 'zap':
      hiss(4200, 2.4, 0.16, 0.1)
      return tone({ type: 'sawtooth', from: 180, to: 420, length: 0.1, level: 0.03, cutoff: 1800 })
    case 'hype':
      return run([12, 16, 19, 24], 'square', 0.09, 0.022, 0.045)
    case 'heal':
      return run([12, 19, 24], 'sine', 0.24, 0.05, 0.07)
    case 'nerve':
      return tone({ type: 'sine', from: hz(12), to: hz(24), length: 0.16, level: 0.06 })
    case 'junk':
      return hiss(1200, 0.5, 0.3, 0.09)
    case 'crowd':
      hiss(1800, 0.3, 0.7, 0.09)
      return run([12, 15, 19], 'sine', 0.2, 0.05, 0.08, 0.08)
    case 'late':
      return tone({ type: 'sawtooth', from: 90, to: 70, length: 0.5, level: 0.06, cutoff: 500 })
    case 'won':
      return run([12, 16, 19, 23], 'triangle', 0.26, 0.05, 0.09)
    case 'lost':
      tone({ type: 'triangle', from: hz(10), to: hz(9), length: 0.3, level: 0.08, cutoff: 1400 })
      tone({ type: 'triangle', from: hz(8), to: hz(4), length: 0.5, level: 0.08, delay: 0.32, cutoff: 1400 })
      return run([12, 15, 19, 22, 26], 'sine', 1.1, 0.045, 0.1, 0.95)
    case 'took':
      return run([19, 24, 28, 31], 'sine', 0.3, 0.045, 0.06)
    case 'over':
      return run([7, 3, 0, -5], 'triangle', 0.5, 0.07, 0.3)
    case 'champion':
      return run([12, 16, 19, 24, 28, 31, 36], 'square', 0.3, 0.026, 0.11)
  }
}
