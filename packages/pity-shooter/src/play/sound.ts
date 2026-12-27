import { mine, type Session } from '../net'
import type { Cue, WeaponKind } from '../rules'
import type { Vec } from '../world'
import { createSynth, HERE, setLoud, type Place, type Synth } from './synth'

/**
 * What everything sounds like, and where from.
 *
 * Sound is how you know about the things behind you, so every noise with a
 * place gets panned to it and fades with distance. The two that matter most
 * are kept unlike anything else: a hit you landed is a dry tick, high for a
 * head, and being hit is low and dull.
 *
 * Under it, a bass pulse that is slow in the lobby and quick in the last
 * thirty seconds.
 */

export type Sounds = {
  hear(session: Session, cues: readonly Cue[]): void
  setMuted(muted: boolean): void
  close(): void
}

export function createSounds(): Sounds | null {
  const synth = createSynth()
  if (!synth) return null
  let hurry = false
  let fighting = false
  let bar = 0
  let nextBeat = synth.context.currentTime + 0.3
  const pulse = window.setInterval(() => {
    // A tab in the background falls behind; it should not catch up all at once.
    if (nextBeat < synth.context.currentTime - 1) nextBeat = synth.context.currentTime
    while (nextBeat < synth.context.currentTime + 0.2) {
      const delay = Math.max(0, nextBeat - synth.context.currentTime)
      beat(synth, bar, delay, fighting)
      nextBeat += 60 / (hurry ? 148 : fighting ? 122 : 96) / 4
      bar = (bar + 1) % 64
    }
  }, 60)

  return {
    hear(session, cues) {
      const { match } = session
      fighting = match.phase === 'play'
      hurry = fighting && match.endsAt - match.now < 30
      for (const cue of cues) voice(synth, session, cue)
    },
    setMuted: (muted) => setLoud(synth, !muted),
    close() {
      window.clearInterval(pulse)
      void synth.context.close()
    },
  }
}

function beat(synth: Synth, bar: number, delay: number, fighting: boolean): void {
  const root = bar < 32 ? -24 : bar < 48 ? -28 : -26
  const bass = [0, 0, 12, 0, 7, 0, 12, 10][bar % 8]
  synth.tone('square', synth.note(root + bass), synth.note(root + bass) * 0.98, 0.11, bar % 4 === 0 ? 0.055 : 0.026, HERE, delay)
  if (!fighting) return
  if (bar % 8 === 0) synth.tone('sine', 130, 42, 0.17, 0.24, HERE, delay)
  if (bar % 8 === 4) synth.hiss(1900, 0.8, 0.09, 0.05, HERE, delay)
  if (bar % 2 === 1) synth.hiss(8200, 2, 0.03, 0.022, HERE, delay)
}

/** Left or right of where you are looking, and quieter with distance. */
function placeOf(session: Session, at: Vec | undefined): Place {
  const you = mine(session)
  if (!you || !at) return { pan: 0, near: 0.25 }
  const dx = at.x - you.body.x
  const dz = at.z - you.body.z
  const far = Math.hypot(dx, dz)
  if (far < 0.5) return HERE
  const side = (Math.cos(you.yaw) * dx - Math.sin(you.yaw) * dz) / far
  return { pan: side * Math.min(0.85, far / 8), near: 1 / (1 + (far / 11) ** 1.6) }
}

function bang(synth: Synth, weapon: WeaponKind, strong: boolean, at: Place): void {
  const deep = strong ? 0.7 : 1
  if (weapon === 'blaster') {
    synth.tone('sawtooth', 1150 * deep, 190, 0.1, 0.12, at)
    synth.hiss(3200, 0.9, 0.05, 0.13, at)
  } else if (weapon === 'scatter') {
    synth.hiss(850, 0.5, 0.26, 0.6, at)
    synth.tone('triangle', 210 * deep, 45, 0.22, 0.42, at)
  } else if (weapon === 'rail') {
    synth.tone('sawtooth', 2600, 85, 0.5, 0.19, at)
    synth.tone('sine', 95, 38, 0.4, 0.5, at)
    synth.hiss(5200, 3, 0.6, 0.12, at, 0.03)
  }
}

function voice(synth: Synth, session: Session, cue: Cue): void {
  const { match, me } = session
  const own = (id: string) => session.playing && id === me.id
  const body = (id: string) => match.fighters.get(id)?.body
  const place = (id: string) => (own(id) ? HERE : placeOf(session, body(id)))
  switch (cue.type) {
    case 'shot':
      bang(synth, cue.weapon, cue.strong, own(cue.by) ? { pan: 0, near: 0.8 } : placeOf(session, cue.from))
      return
    case 'lob':
      synth.tone('sine', 170, 420, 0.16, 0.34, place(cue.by))
      synth.hiss(700, 1.2, 0.1, 0.2, place(cue.by))
      return
    case 'blast': {
      const at = placeOf(session, cue.at)
      const wide = { ...at, near: Math.min(1, at.near * 1.8) }
      synth.tone('sine', 120, 28, 0.7, 0.75, wide)
      synth.hiss(420, 0.4, 0.6, 0.7, wide)
      return
    }
    case 'hurt':
      if (own(cue.to)) {
        synth.tone('square', 150, 62, 0.14, 0.2)
        if (cue.shielded) synth.tone('sine', 1400, 700, 0.12, 0.1)
      } else if (own(cue.by)) {
        synth.tone('square', cue.head ? 2300 : 1500, cue.head ? 2300 : 1350, 0.045, cue.head ? 0.13 : 0.08)
      }
      return
    case 'died':
      if (own(cue.who)) {
        synth.tone('sawtooth', 520, 48, 0.9, 0.2)
        ;[3, 2, -2].forEach((semitones, index) =>
          synth.tone('triangle', synth.note(semitones), synth.note(semitones - 1), 0.34, 0.2, HERE, 0.35 + index * 0.27),
        )
      } else if (own(cue.by)) {
        ;[12, 19, 24].forEach((semitones, index) =>
          synth.tone('triangle', synth.note(semitones), synth.note(semitones), 0.2, 0.17, HERE, index * 0.06),
        )
      } else synth.hiss(1400, 1.5, 0.35, 0.3, place(cue.who))
      return
    case 'took': {
      const at = place(cue.who)
      const steps = cue.kind === 'overdrive' ? [0, 7, 12, 19, 24] : cue.kind === 'heart' ? [12, 16, 19] : [7, 14, 19]
      steps.forEach((semitones, index) =>
        synth.tone(cue.kind === 'overdrive' ? 'sawtooth' : 'sine', synth.note(semitones), synth.note(semitones), 0.22, 0.11, at, index * 0.055),
      )
      return
    }
    case 'arrived':
      if (own(cue.who)) synth.tone('sine', 260, 900, 0.32, 0.12)
      return
    case 'step':
      if (cue.what === 'pad') synth.tone('sine', 180, 980, 0.42, 0.24, place(cue.who))
      else if (own(cue.who)) {
        if (cue.what === 'jump') synth.tone('sine', 240, 430, 0.11, 0.08)
        else synth.hiss(260, 1, 0.09, 0.26)
      }
      return
    case 'empty':
      if (own(cue.who)) synth.tone('square', 900, 260, 0.13, 0.09)
      return
    case 'started':
      ;[0, 0, 12].forEach((semitones, index) =>
        synth.tone('square', synth.note(semitones), synth.note(semitones), index === 2 ? 0.5 : 0.14, 0.12, HERE, index * 0.2),
      )
      return
    case 'over': {
      const won = cue.winner !== null && own(cue.winner)
      ;(won ? [0, 4, 7, 12, 16, 19, 24] : [7, 3, 0, -5]).forEach((semitones, index) =>
        synth.tone('triangle', synth.note(semitones), synth.note(semitones), 0.5, 0.18, HERE, index * (won ? 0.09 : 0.24)),
      )
      return
    }
  }
}
