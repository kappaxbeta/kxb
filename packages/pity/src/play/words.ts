/**
 * Pity, in English and German.
 *
 * In the package rather than the app's dictionaries because a game draws itself:
 * see `packages/maumau/src/play/words.ts` for the argument. The app only says
 * which of these the reader has.
 */

export const TONGUES = ['en', 'de'] as const
export type Tongue = (typeof TONGUES)[number]

/** English for a locale this has not been written in. */
export const tongueFor = (locale: string | null | undefined): Tongue =>
  TONGUES.find((tongue) => tongue === locale) ?? 'en'

const EN = {
  score: 'Score',
  best: 'Best',
  lines: 'Lines',
  level: 'Level',
  next: 'Next',
  held: 'Hold',
  start: 'Play',
  resume: 'Carry on',
  again: 'Again',
  pause: 'Pause',
  paused: 'Paused',
  over: 'What a pity.',
  newBest: 'Your best yet.',
  /** Shown when four rows go at once. */
  four: 'No pity!',
  keys: {
    move: 'Move',
    turn: 'Turn',
    down: 'Faster',
    drop: 'Drop',
    hold: 'Hold',
    pause: 'Pause',
  },
  space: 'Space',
  pad: {
    left: 'Left',
    right: 'Right',
    cw: 'Turn',
    down: 'Faster',
    drop: 'Drop',
    hold: 'Hold',
  },
}

export type Words = typeof EN

const DE: Words = {
  score: 'Punkte',
  best: 'Rekord',
  lines: 'Reihen',
  level: 'Stufe',
  next: 'Als Nächstes',
  held: 'Gemerkt',
  start: 'Spielen',
  resume: 'Weiter',
  again: 'Nochmal',
  pause: 'Pause',
  paused: 'Pause',
  over: 'Wie schade.',
  newBest: 'Dein neuer Rekord.',
  four: 'Gnadenlos!',
  keys: {
    move: 'Bewegen',
    turn: 'Drehen',
    down: 'Schneller',
    drop: 'Fallen lassen',
    hold: 'Merken',
    pause: 'Pause',
  },
  space: 'Leertaste',
  pad: {
    left: 'Links',
    right: 'Rechts',
    cw: 'Drehen',
    down: 'Schneller',
    drop: 'Fallen',
    hold: 'Merken',
  },
}

export const WORDS: Record<Tongue, Words> = { en: EN, de: DE }
