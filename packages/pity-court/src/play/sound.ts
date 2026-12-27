import { createSynth, setLoud, type Synth } from './synth'

/**
 * What the court sounds like. Silent until `wake`, because a browser wants a
 * finger on something first.
 *
 * No music on purpose: this is played with everybody's phone in one room, and
 * eight copies of a tune a tenth of a second apart are not a tune.
 */
export type Sound = ReturnType<typeof createSound>

export function createSound() {
  let synth: Synth | null = null
  let loud = true

  const run = (notes: number[], type: OscillatorType, level: number, gap = 0.08, long = 0.22) => {
    if (!synth) return
    const now = synth.context.currentTime
    notes.forEach((from, index) => synth!.tone({ type, from, long, level, cutoff: 3200, when: now + index * gap }))
  }
  const knock = (when: number, level = 0.5) => {
    if (!synth) return
    const at = synth.context.currentTime + when
    synth.tone({ type: 'sine', from: 190, to: 58, long: 0.17, level, when: at })
    synth.hiss({ frequency: 1500, to: 300, long: 0.06, level: level * 0.5, when: at })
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
    gavel() {
      knock(0)
      knock(0.24)
      knock(0.62, 0.7)
    },
    /** The last seconds, out loud. */
    tick: (urgent: boolean) => run([urgent ? 1320 : 990], 'square', 0.035, 0, 0.05),
    paper: () => synth?.hiss({ frequency: 5200, to: 1800, q: 0.6, long: 0.16, level: 0.14 }),
    handIn() {
      knock(0, 0.28)
      run([523, 784], 'triangle', 0.1, 0.07)
    },
    card: () => run([392, 523, 659, 784, 1047], 'square', 0.045, 0.055, 0.12),
    /** Applause, or three falling notes: "aww". */
    verdict(free: boolean) {
      knock(0, 0.7)
      if (free) {
        for (let clap = 0; clap < 26; clap += 1) synth?.hiss({ frequency: 1500 + Math.random() * 1600, q: 0.9, long: 0.06, level: 0.07, when: (synth?.context.currentTime ?? 0) + 0.25 + Math.random() * 1.5 })
        run([523, 659, 784, 1047], 'triangle', 0.1, 0.1, 0.4)
      } else run([392, 349, 262], 'triangle', 0.13, 0.2, 0.42)
    },
    over: () => run([392, 523, 659, 784, 659, 1047], 'triangle', 0.12, 0.14, 0.45),
    close() {
      void synth?.context.close()
      synth = null
    },
  }
}
