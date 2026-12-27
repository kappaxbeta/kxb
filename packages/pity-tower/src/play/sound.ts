import type { Cue, Side } from '../sim'
import { playMusic } from './music'
import { createSynth, setLoud, type Synth } from './synth'

/** What everything sounds like. Silent until `wake`, because a browser wants a finger on something first. */
export type Sound = ReturnType<typeof createSound>

export function createSound() {
  let synth: Synth | null = null
  let music: ReturnType<typeof playMusic> | null = null
  let loud = true
  const last: Record<string, number> = {}

  const tone: Synth['tone'] = (note) => synth?.tone(note)
  const run = (notes: number[], type: OscillatorType, level: number, gap = 0.08) => {
    if (synth) notes.forEach((from, index) => tone({ type, from, long: 0.24, level, cutoff: 3200, when: synth!.context.currentTime + index * gap }))
  }
  /** Forty towers are not forty noises: one of each kind at a time, this far apart. */
  const rarely = (what: string, gap: number): boolean => {
    const now = synth?.context.currentTime ?? 0
    if (now - (last[what] ?? -9) < gap) return false
    last[what] = now
    return true
  }

  return {
    wake() {
      synth ??= createSynth()
      if (synth) setLoud(synth, loud)
      void synth?.context.resume()
    },
    music(on: boolean) {
      if (on && synth && !music) music = playMusic(synth)
      else if (!on) {
        music?.stop()
        music = null
      }
    },
    mood: (crowd: number, dawn: number) => music?.mood(crowd, dawn),
    loud(on: boolean) {
      loud = on
      if (synth) setLoud(synth, on)
    },
    click: () => tone({ type: 'square', from: 880, to: 1180, long: 0.05, level: 0.03 }),
    no: () => tone({ type: 'sawtooth', from: 170, to: 110, long: 0.18, level: 0.07, cutoff: 700 }),
    cue(cue: Cue, me: Side | null) {
      if (!synth) return
      switch (cue.type) {
        case 'hit':
          if (cue.kind === 'palm' && rarely('palm', 0.09)) tone({ type: 'triangle', from: 620, to: 330, long: 0.06, level: 0.04 })
          else if (cue.kind === 'boombox' && rarely('boombox', 0.2)) tone({ type: 'sine', from: 105, to: 40, long: 0.24, level: 0.24 })
          else if (cue.kind === 'crt' && rarely('crt', 0.12)) synth.hiss({ frequency: 4200, to: 1800, q: 2.2, long: 0.12, level: 0.1 })
          else if (cue.kind === 'bust' && rarely('bust', 0.15)) tone({ type: 'sawtooth', from: 1500, to: 170, long: 0.26, level: 0.055, cutoff: 3000 })
          break
        case 'fallen':
          if (cue.kind === 'manager') synth.hiss({ frequency: 500, to: 50, q: 0.4, long: 0.9, level: 0.4 })
          else if (rarely('fallen', 0.07)) tone({ type: 'square', from: 360, to: 90, long: 0.12, level: 0.035, cutoff: 1800 })
          break
        case 'through':
          run([330, 247, 196], 'sawtooth', me === 1 ? 0.03 : 0.08, 0.07)
          if (me === 1) run([784, 1047], 'square', 0.04, 0.06)
          break
        case 'built':
          run(cue.level > 1 ? [523, 659, 988] : [440, 659], 'triangle', 0.08, 0.055)
          break
        case 'sold':
          run([988, 740], 'triangle', 0.06, 0.05)
          break
        case 'sent':
          if (rarely('sent', 0.06)) tone({ type: 'triangle', from: cue.gate === 0 ? 520 : 390, to: cue.gate === 0 ? 700 : 520, long: 0.08, level: 0.05 })
          break
        case 'pity':
          run([392, 494, 587, 740], 'sine', cue.side === me ? 0.09 : 0.03, 0.09)
          break
        case 'rewind':
          for (let turn = 0; turn < 7; turn += 1) tone({ type: 'sawtooth', from: 300 + turn * 140, to: 700 + turn * 190, long: 0.13, level: 0.035, cutoff: 2600, when: synth.context.currentTime + turn * 0.12 })
          synth.hiss({ frequency: 2400, to: 5200, q: 0.8, long: 0.95, level: 0.13 })
          break
        case 'glitch':
          for (let turn = 0; turn < 6; turn += 1) tone({ type: 'square', from: 90 + ((turn * 577) % 900), long: 0.05, level: 0.06, when: synth.context.currentTime + turn * 0.05 })
          break
        case 'hour':
          run([523, 392], 'sine', 0.1, 0.26)
          break
        case 'over':
          run(me === null || cue.winner === me ? [523, 659, 784, 988, 1175, 1568] : [494, 440, 392, 330], 'square', 0.055, 0.15)
      }
    },
    close() {
      music?.stop()
      music = null
      void synth?.context.close()
      synth = null
    },
  }
}
