import { playMusic } from './music'
import { createSynth, setLoud, type Synth } from './synth'

/** What everything sounds like. Silent until `wake`, because a browser wants a finger on something first. */
export function createSound() {
  let synth: Synth | null = null
  let music: ReturnType<typeof playMusic> | null = null
  let loud = true

  const tone: Synth['tone'] = (note) => synth?.tone(note)
  const hiss: Synth['hiss'] = (noise) => synth?.hiss(noise)
  const run = (notes: number[], type: OscillatorType, level: number, gap: number, long = 0.3) => {
    if (synth) notes.forEach((from, index) => tone({ type, from, long, level, cutoff: 3200, when: synth!.context.currentTime + index * gap }))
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
    company: (share: number) => music?.company(share),
    loud(on: boolean) {
      loud = on
      if (synth) setLoud(synth, on)
    },
    click: () => tone({ type: 'square', from: 880, to: 1180, long: 0.05, level: 0.03 }),
    no: () => tone({ type: 'triangle', from: 170, to: 120, long: 0.12, level: 0.1, cutoff: 700 }),
    /** Wheels on tiles, for as long as they roll. */
    roll: (seconds: number) => hiss({ frequency: 260, to: 900, q: 1.4, long: Math.max(0.1, seconds), level: 0.13 }),
    /** Marble against something, harder the further it came. */
    stop: (far: number) => tone({ type: 'sine', from: 150 - far * 6, to: 55, long: 0.16, level: Math.min(0.3, 0.1 + far * 0.035) }),
    /** One more of them, one note higher. */
    meet: (held: number) => run([392, 494, 587, 740, 880, 988].slice(Math.max(0, held - 2), held + 1), 'triangle', 0.09, 0.07, 0.42),
    splash() {
      hiss({ frequency: 1400, to: 240, q: 0.5, long: 0.42, level: 0.26 })
      run([500, 380, 290], 'sine', 0.06, 0.09, 0.12)
    },
    back: () => tone({ type: 'triangle', from: 520, to: 300, long: 0.12, level: 0.06 }),
    pity: () => run([659, 784, 988], 'sine', 0.05, 0.09, 0.5),
    solved: () => run([523, 659, 784, 988, 1175, 1568], 'square', 0.045, 0.1),
    close() {
      music?.stop()
      music = null
      void synth?.context.close()
      synth = null
    },
  }
}
