import type { Cue } from '../sim'
import type { Tab } from '../scene'
import { playMusic } from './music'
import { createSynth, setLoud, type Synth } from './synth'
import type { Speaker } from './talk'

/** What everything sounds like. Silent until `wake`, because a browser wants a finger on something first. */
export type Sound = ReturnType<typeof createSound>

const VOICE: Record<Speaker, number> = { steward: 330, chroma: 220, static: 440, cassette: 130 }

export function createSound() {
  let synth: Synth | null = null
  let music: ReturnType<typeof playMusic> | null = null
  let loud = true
  let shots = 0

  const wake = () => {
    synth ??= createSynth()
    if (synth) setLoud(synth, loud)
    void synth?.context.resume()
  }
  const tone: Synth['tone'] = (note) => synth?.tone(note)
  const run = (notes: number[], type: OscillatorType, level: number, gap = 0.08) => {
    if (synth) notes.forEach((from, index) => tone({ type, from, long: 0.22, level, cutoff: 3000, when: synth!.context.currentTime + index * gap }))
  }

  return {
    wake,
    music(on: boolean) {
      if (on && synth && !music) music = playMusic(synth)
      else if (!on) {
        music?.stop()
        music = null
      }
    },
    mood: (fight: boolean) => music?.setFight(fight),
    loud(on: boolean) {
      loud = on
      if (synth) setLoud(synth, on)
    },
    click: () => tone({ type: 'square', from: 880, to: 1180, long: 0.05, level: 0.03 }),
    yes: () => run([660, 990], 'square', 0.035, 0.05),
    no: () => tone({ type: 'sawtooth', from: 170, to: 110, long: 0.2, level: 0.08, cutoff: 700 }),
    talk: (who: Speaker) => run([1, 1.2, 0.9, 1.1, 1].map((by) => VOICE[who] * by), 'square', 0.03, 0.07),
    cue(cue: Cue, me: number, planet: number, tab: Tab) {
      if (!synth) return
      const here = 'planet' in cue && cue.planet === planet
      if (cue.type === 'shot') {
        // A battle is a hundred shots a second; a tenth of them is what a battle sounds like.
        const now = synth.context.currentTime
        if (!here || tab !== (cue.space ? 'orbit' : 'surface') || now - shots < 0.06) return
        shots = now
        const deep = cue.kind === 'walker' || cue.kind === 'cruiser' || cue.by === 'cannon'
        tone({ type: 'sawtooth', from: deep ? 420 : 1300 + Math.random() * 500, to: deep ? 60 : 260, long: deep ? 0.3 : 0.1, level: deep ? 0.09 : 0.03, cutoff: 2600 })
      } else if (cue.type === 'boom') {
        if (here && tab === (cue.space ? 'orbit' : 'surface')) synth.hiss({ frequency: 700, to: 60, q: 0.4, long: 0.5 + cue.big * 0.12, level: Math.min(0.45, 0.14 + cue.big * 0.06) })
      } else if (cue.type === 'coming' && cue.owner === me) run([440, 330, 440, 330], 'sawtooth', 0.07, 0.16)
      else if ((cue.type === 'landed' || cue.type === 'orbit') && cue.owner === me) run([520, 390, 520, 390, 520], 'sawtooth', 0.08, 0.11)
      else if (cue.type === 'taken') run(cue.by === me ? [523, 659, 784, 1047] : cue.from === me ? [392, 330, 262, 196] : [], 'square', 0.06, 0.12)
      else if (cue.type === 'built' && cue.owner === me && cue.kind !== 'wall') run([523, 784], 'triangle', 0.07, 0.07)
      else if (cue.type === 'ready' && cue.owner === me) run([392, 523], 'triangle', 0.05, 0.06)
      else if (cue.type === 'hauled' && cue.owner === me) run([988, 1319], 'triangle', 0.05, 0.06)
      else if (cue.type === 'won') run(cue.empire === me ? [523, 659, 784, 1047, 1319, 1568] : [392, 370, 349, 330], 'square', 0.07, 0.16)
    },
    close() {
      music?.stop()
      music = null
      void synth?.context.close()
      synth = null
    },
  }
}
