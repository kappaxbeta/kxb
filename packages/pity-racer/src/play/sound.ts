import { myCar, type Session } from '../net'
import { sparkOf, TOP, type Cue } from '../race'
import { apart } from '../track'
import { playMusic } from './music'
import { createEngine, createSynth, setLoud } from './synth'

/** What happened, as noise: yours at full volume, everybody else's by how far off they are. */
export type Sounds = {
  hear(session: Session, cues: readonly Cue[]): void
  /** Once a frame: the engine, and the tape's idea of how exciting this is. */
  hum(session: Session, driving: boolean): void
  setMuted(muted: boolean): void
  close(): void
}

const note = (semitones: number) => 220 * 2 ** (semitones / 12)

export function createSounds(): Sounds | null {
  const synth = createSynth()
  if (!synth) return null
  const { context, tone, hiss } = synth
  if (context.state !== 'running') void context.resume()
  const engine = createEngine(synth)
  const music = playMusic(synth)
  let spark = 0
  const run = (notes: number[], type: OscillatorType, long: number, level: number, gap: number) =>
    notes.forEach((n, index) => tone({ type, from: note(n), long, level, when: context.currentTime + index * gap }))

  return {
    hear(session, cues) {
      const me = myCar(session)
      const { length } = session.race.course.road
      for (const cue of cues) {
        const mine = 'who' in cue && cue.who === me?.id
        const other = 'who' in cue ? session.race.cars.get(cue.who) : undefined
        const near = mine ? 1 : me && other ? Math.max(0, 1 - Math.abs(apart(length, me.s, other.s)) / 70) * 0.5 : 0
        switch (cue.type) {
          case 'light':
            tone({ type: 'square', from: note(3), long: 0.22, level: 0.09, cutoff: 2400 })
            break
          case 'go':
            tone({ type: 'square', from: note(15), long: 0.7, level: 0.1, cutoff: 3000 })
            hiss({ frequency: 700, to: 3000, long: 0.5, level: 0.12 })
            break
          case 'boost':
            if (near < 0.05) break
            hiss({ frequency: 500, to: 4200, long: 0.55, level: 0.26 * near })
            tone({ type: 'sawtooth', from: 180, to: 820, long: 0.4, level: 0.07 * near, cutoff: 2600 })
            break
          case 'hop':
            if (mine) tone({ type: 'sine', from: 240, to: 430, long: 0.09, level: 0.08 })
            break
          case 'bump':
            if (near > 0.05) hiss({ frequency: 2600, to: 900, long: 0.12 + cue.hard * 0.15, level: (0.05 + cue.hard * 0.22) * near })
            break
          case 'box':
            if (mine) run([12, 19, 24], 'triangle', 0.14, 0.1, 0.05)
            break
          case 'item':
            if (mine) run([24, 31], 'square', 0.12, 0.05, 0.07)
            break
          case 'shot':
            if (cue.shot.by === me?.id || near > 0) tone({ type: 'square', from: cue.shot.kind === 'mine' ? 300 : 1200, to: 160, long: 0.24, level: 0.07 })
            break
          case 'hit':
            if (near < 0.05 && cue.by !== me?.id) break
            if (cue.blocked) tone({ type: 'sine', from: 1500, to: 400, long: 0.35, level: 0.14 })
            else {
              hiss({ frequency: 1200, to: 200, q: 0.5, long: 0.7, level: 0.4 * Math.max(near, 0.3) })
              tone({ type: 'sawtooth', from: 420, to: 60, long: 0.7, level: 0.1 * Math.max(near, 0.3), cutoff: 1400 })
            }
            break
          case 'storm':
            hiss({ frequency: 300, to: 5000, q: 0.4, long: 0.9, level: 0.3 })
            tone({ type: 'sawtooth', from: 900, to: 50, long: 1, level: 0.08, cutoff: 1800 })
            break
          case 'lap':
            if (mine) run(cue.lap === session.race.settings.laps ? [12, 15, 19, 24, 27, 31] : [12, 19, 24], 'square', 0.16, 0.05, 0.08)
            break
          case 'finish':
            if (mine) run([12, 16, 19, 24, 28, 31, 36], 'triangle', 0.5, 0.1, 0.1)
            break
        }
      }
    },
    hum(session, driving) {
      const car = driving ? myCar(session) : null
      const { race } = session
      engine.set(car?.speed ?? 0, car && car.boost > 0 ? 1 : 0, car !== null && car.finished === null && !session.paused)
      music.setFull(driving && race.phase !== 'count')
      music.setQuick(car !== null && car.finished === null && race.settings.laps > 1 && car.s > (race.settings.laps - 1) * race.course.road.length)
      // Each new colour of spark has its own chirp.
      const now = car && car.sliding !== 0 ? sparkOf(car.charge) : 0
      if (now > spark) tone({ type: 'triangle', from: note(now === 2 ? 31 : 24), to: note(now === 2 ? 38 : 28), long: 0.12, level: 0.09 })
      spark = now
      if (car && car.sliding !== 0 && car.speed < TOP * 3 && Math.random() < 0.3) hiss({ frequency: 1500 + Math.random() * 500, q: 3, long: 0.09, level: 0.05 })
    },
    setMuted: (muted) => setLoud(synth, !muted),
    close() {
      music.stop()
      void context.close()
    },
  }
}
