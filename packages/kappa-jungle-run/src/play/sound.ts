import { regionAt, type SlabKind } from '../course'
import type { Cue, Run } from '../run'
import { makeMusic, pitch } from './music'
import { makeSynth } from './synth'

/** What each floor sounds like under a dragon. */
const FLOORS: Record<SlabKind, readonly [hz: number, hiss: number]> = {
  stone: [110, 700],
  log: [180, 420],
  leaf: [240, 1800],
  bridge: [215, 520],
  crumble: [95, 1100],
  raft: [150, 900],
  mushroom: [90, 300],
}

/** Turns what happened into noise. The balls climb the scale of the place he is in, so a clean row is a tune. */
export function createSounds() {
  const synth = makeSynth()
  const music = makeMusic(synth)
  const { tone, hiss } = synth

  return {
    wake: synth.wake,
    mute: synth.mute,
    close: synth.close,
    /** A colour put on: two notes, one of them up. */
    pick() {
      tone({ type: 'sine', from: 520, to: 780, length: 0.12, level: 0.1 })
      hiss(1500, 1, 0.12, 0.05, 0.03)
    },
    tick(run: Run, dt: number) {
      music.tick(dt, (run.speed - 9) / 8.5, regionAt(run.s).id)
    },
    hear(run: Run, cues: readonly Cue[]) {
      const region = regionAt(run.s).id
      for (const cue of cues) {
        switch (cue.type) {
          case 'jump':
            tone({ type: 'sine', from: 260, to: 560, length: 0.14, level: 0.1 })
            break
          case 'flap':
            hiss(620, 0.8, 0.2, 0.26)
            hiss(420, 0.8, 0.16, 0.18, 0.09)
            break
          case 'land': {
            const [hz, rough] = FLOORS[cue.kind]
            tone({ type: 'sine', from: hz * 1.4, to: hz * 0.6, length: 0.12, level: cue.hard ? 0.3 : 0.17 })
            hiss(rough, 0.9, 0.09, cue.hard ? 0.18 : 0.09)
            break
          }
          case 'bounce':
            tone({ type: 'sine', from: 150, to: 720, length: 0.34, level: 0.2 })
            tone({ type: 'triangle', from: 300, to: 1200, length: 0.26, level: 0.06, delay: 0.03 })
            break
          case 'grab':
            hiss(500, 1.2, 0.12, 0.2)
            break
          case 'wall':
            hiss(1300, 0.7, 0.3, 0.12)
            break
          case 'duck':
            hiss(2400, 0.6, 0.4, 0.13)
            break
          case 'orb': {
            const hz = pitch(region, 5 + Math.min(12, cue.row - 1))
            tone({ type: 'sine', from: hz, length: 0.22, level: 0.12 })
            tone({ type: 'triangle', from: hz * 2, length: 0.1, level: 0.035 })
            if (cue.orb.worth > 1) [0, 2, 4, 7].forEach((up, n) => tone({ type: 'sine', from: pitch(region, 7 + up), length: 0.25, level: 0.09, delay: 0.05 * n }))
            break
          }
          case 'charge':
            ;[5, 7, 9, 12].forEach((note, n) => tone({ type: 'triangle', from: pitch(region, note), length: 0.4, level: 0.09, delay: n * 0.07 }))
            break
          case 'crumble':
            hiss(260, 1.3, 0.5, 0.3)
            break
          case 'bump':
            tone({ type: 'square', from: 170, to: 60, length: 0.2, level: 0.12, cutoff: 700 })
            hiss(380, 0.8, 0.2, 0.3)
            break
          case 'rescue':
            tone({ type: 'sawtooth', from: 110, to: 880, length: 0.7, level: 0.09, cutoff: 1800 })
            ;[0, 2, 4, 5, 7, 9].forEach((note, n) => tone({ type: 'sine', from: pitch(region, note + 5), length: 0.5, level: 0.08, delay: 0.1 + n * 0.08 }))
            break
          case 'region':
            ;[0, 4, 7].forEach((note, n) => tone({ type: 'sine', from: pitch(cue.id, note), length: 1.2, level: 0.08, delay: n * 0.12, attack: 0.03 }))
            break
          case 'over':
            ;[4, 3, 1, 0].forEach((note, n) => tone({ type: 'triangle', from: pitch(region, note), length: 0.5, level: 0.12, delay: n * 0.19, cutoff: 1500 }))
            break
        }
      }
    },
  }
}
export type Sounds = ReturnType<typeof createSounds>
