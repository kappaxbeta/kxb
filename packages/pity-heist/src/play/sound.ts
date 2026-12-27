import type { Cue } from '../rules'
import { createSynth, setLoud, type Synth } from './synth'

/** What everything sounds like. Silent until `wake`, because a browser wants a finger on something first. */
export type Sound = ReturnType<typeof createSound>

export function createSound() {
  let synth: Synth | null = null
  let loud = true
  let beat = 0
  let siren = 0

  const run = (notes: number[], type: OscillatorType, level: number, gap = 0.08, long = 0.22) => {
    if (!synth) return
    const now = synth.context.currentTime
    notes.forEach((from, index) => synth!.tone({ type, from, long, level, cutoff: 3200, when: now + index * gap }))
  }

  return {
    wake() {
      synth ??= createSynth()
      if (synth) setLoud(synth, loud)
      void synth?.context.resume()
    },
    loud(on: boolean) {
      loud = on
      if (synth) setLoud(synth, on)
    },
    click: () => run([880, 1180], 'square', 0.03, 0.04, 0.06),
    /** A heart that beats faster the surer they are, and the bell once it is ringing. */
    tense(meter: number, ringing: boolean, dt: number) {
      if (!synth) return
      beat = meter > 0.02 ? beat - dt : 0
      if (meter > 0.02 && beat <= 0) {
        beat = 0.42 - meter * 0.26
        synth.tone({ type: 'sine', from: 90 + meter * 70, to: 42, long: 0.16, level: 0.35 })
      }
      siren = ringing ? siren - dt : 0
      if (ringing && siren <= 0) {
        siren = 0.9
        run([740, 554], 'sawtooth', 0.045, 0.45, 0.42)
      }
    },
    cue(cue: Cue, me: string) {
      if (!synth) return
      const mine = 'who' in cue && cue.who === me
      if (cue.type === 'began') run([196, 247, 294, 392], 'triangle', 0.12, 0.11, 0.3)
      else if (cue.type === 'spotted' && mine) run([620, 930], 'square', 0.05, 0.06, 0.1)
      else if (cue.type === 'opened') run([330, 440, 660], 'triangle', 0.1, 0.06)
      else if (cue.type === 'locked') synth.hiss({ frequency: 900, to: 240, long: 0.12, level: 0.12 })
      else if (cue.type === 'lifted') run([523, 659, 988], 'square', 0.05, 0.06)
      else if (cue.type === 'dropped') synth.hiss({ frequency: 420, to: 90, q: 0.5, long: 0.25, level: 0.25 })
      else if (cue.type === 'banked') run([523, 659, 784, 1047, 1319], 'square', 0.06, 0.07)
      // Three falling notes: "aww".
      else if (cue.type === 'caught') run([392, 349, 262], 'triangle', mine ? 0.2 : 0.1, 0.19, 0.4)
      else if (cue.type === 'freed') run([660, 550, 660], 'triangle', 0.08, 0.1)
      else if (cue.type === 'over') run([523, 494, 523, 784], 'triangle', 0.12, 0.16, 0.4)
    },
    close() {
      void synth?.context.close()
      synth = null
    },
  }
}
