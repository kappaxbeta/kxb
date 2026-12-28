import { tongue } from '@kxb/tongue'
import { GLASS } from './german/glass'

export const GERMAN = {
  ...GLASS,

  // On the box.
  'HYPERWAVE · HOLO · 3 BALL': 'HYPERWAVE · HOLO · 3 BÄLLE',
  'BEST {n}': 'REKORD {n}',
  'TABLE HW88': 'TISCH HW88',
  'NO DRAIN': 'KEIN BALL',
  'LEFT BEHIND*': 'IST ALLEIN*',
  'drained? the machine cares': 'Ball weg? der Automat fühlt mit',
  PLAY: 'LOS',
  'TOUCH · KEYS': 'TOUCH · TASTEN',
  '3 BALLS': '3 BÄLLE',
  '1 PLAYER': '1 SPIELER',
  '*a post rises every time you drain': '*Ball verloren? ein Pfosten fährt hoch',

  // Over the glass.
  SAVE: 'RETTER',
  Letters: 'Buchstaben',
  'What the machine is doing for you': 'Was der Automat für dich tut',
  'BALL SAVE': 'BALLRETTER',
  KICKBACKS: 'KICKBACKS',
  'MERCY POST': 'GNADENPFOSTEN',
  'BIG FLIPPERS': 'LANGE FLIPPER',
  'Sound on': 'Ton an',
  'Sound off': 'Ton aus',
  'HOLD TO PULL · LET GO TO LAUNCH': 'GEDRÜCKT HALTEN · DANN LOSLASSEN',
  'HOLD ↓ OR SPACE TO PULL · ← → FLIP': '↓ ODER LEERTASTE HALTEN · ← → FLIPPERN',
  '◀ FLIP': '◀ FLIPPER',
  'FLIP ▶': 'FLIPPER ▶',

  // The end.
  'NEW BEST ON THIS MACHINE': 'NEUER REKORD AN DIESEM AUTOMATEN',
  'IT FELT SORRY FOR YOU {n} TIME.': 'DER AUTOMAT HATTE {n} MAL MITLEID.',
  'IT FELT SORRY FOR YOU {n} TIMES.': 'DER AUTOMAT HATTE {n} MAL MITLEID.',
  'PLAY AGAIN': 'NOCH EINMAL',

  // On a gamepad.
  'Left flipper': 'Linker Flipper',
  'Right flipper': 'Rechter Flipper',
  'Left flipper too': 'Auch linker Flipper',
  'Right flipper too': 'Auch rechter Flipper',
  'Pull the plunger, let go to launch': 'Feder spannen, Loslassen schießt',
} as const

export const t = tongue(GERMAN)

/** A sentence there is German for. A table of these can be handed to `t.any` safely. */
export type Said = Parameters<typeof t>[0]
