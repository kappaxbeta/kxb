import type { Happening } from '../rules'
import { playMusic } from './music'
import { createSynth, setLoud, type Synth } from './synth'

/** What everything sounds like. Silent until `wake`, because a browser wants a finger on something first. */
export type Sound = ReturnType<typeof createSound>

export function createSound() {
  let synth: Synth | null = null
  let music: ReturnType<typeof playMusic> | null = null
  let loud = true

  const tone: Synth['tone'] = (note) => synth?.tone(note)
  const run = (notes: number[], type: OscillatorType, level: number, gap = 0.08) => {
    if (synth) notes.forEach((from, index) => tone({ type, from, long: 0.26, level, cutoff: 3000, when: synth!.context.currentTime + index * gap }))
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
    mood: (floor: number, danger: number) => music?.mood(floor, danger),
    loud(on: boolean) {
      loud = on
      if (synth) setLoud(synth, on)
    },
    click: () => tone({ type: 'square', from: 880, to: 1180, long: 0.05, level: 0.03 }),
    no: () => tone({ type: 'sawtooth', from: 150, to: 110, long: 0.12, level: 0.05, cutoff: 600 }),
    /** One noise per kind of thing in a beat, however many of it there were. */
    beat(beats: readonly Happening[]) {
      if (!synth) return
      const heard = new Set<string>()
      for (const what of beats) {
        const key = what.type === 'hurt' ? `hurt${what.who === 0}` : what.type === 'strike' ? `strike${what.kind}` : what.type
        if (heard.has(key)) continue
        heard.add(key)
        one(what)
      }
    },
    close() {
      music?.stop()
      music = null
      void synth?.context.close()
      synth = null
    },
  }

  function one(what: Happening): void {
    if (!synth) return
    switch (what.type) {
      case 'step':
        return tone({ type: 'triangle', from: what.who === 0 ? 300 : 190, to: what.who === 0 ? 420 : 150, long: 0.07, level: what.who === 0 ? 0.07 : 0.03 })
      case 'wait':
        return tone({ type: 'sine', from: 240, to: 220, long: 0.12, level: 0.05 })
      case 'bump':
        return synth.hiss({ frequency: 1700, to: 500, q: 0.7, long: 0.09, level: 0.16 })
      case 'hurt':
        if (what.who !== 0) return tone({ type: 'square', from: 420, to: 180, long: 0.09, level: 0.05, cutoff: 2200 })
        run([233, 175, 139], 'sawtooth', 0.09, 0.06)
        return synth.hiss({ frequency: 700, to: 90, q: 0.5, long: 0.35, level: 0.25 })
      case 'gone':
        return run(what.kind === 'manager' ? [784, 659, 523, 392, 262, 131] : [494, 740], 'square', 0.045, what.kind === 'manager' ? 0.09 : 0.05)
      case 'strike':
        if (what.kind === 'bust') return tone({ type: 'sawtooth', from: 1600, to: 200, long: 0.24, level: 0.05, cutoff: 3200 })
        if (what.kind === 'dolphin') return tone({ type: 'sine', from: 900, to: 2300, long: 0.2, level: 0.05 })
        if (what.kind === 'popup' || what.kind === 'manager') return synth.hiss({ frequency: 420, to: 60, q: 0.4, long: 0.4, level: 0.26 })
        return synth.hiss({ frequency: 900, to: 300, q: 0.9, long: 0.08, level: 0.1 })
      case 'favour':
        return run([1175, 1480], 'sine', 0.045, 0.06)
      case 'saved':
        return run([988, 1319, 1760], 'triangle', 0.06, 0.05)
      case 'heart':
        return run([523, 659, 880], 'triangle', 0.08, 0.07)
      case 'late':
        return run([392, 311], 'sine', 0.12, 0.22)
      case 'call':
        return run([587, 440, 587, 440], 'square', 0.04, 0.1)
      case 'took':
        return run([659, 988], 'triangle', 0.08, 0.06)
      case 'clear':
        return run([523, 659, 784, 1047], 'square', 0.045, 0.08)
      case 'dead':
        for (let turn = 0; turn < 9; turn += 1) tone({ type: 'sawtooth', from: 520 - turn * 46, to: 470 - turn * 48, long: 0.2, level: 0.045, cutoff: 1500, when: synth.context.currentTime + turn * 0.12 })
        return
      case 'out':
        return run([523, 659, 784, 988, 1175, 1568, 1319, 1568], 'square', 0.055, 0.14)
    }
  }
}
