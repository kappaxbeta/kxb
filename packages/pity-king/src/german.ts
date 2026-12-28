import { tongue } from '@kxb/tongue'

export const GERMAN = {
  // On the box.
  'HOLO · HYPERWAVE · 3 TOWERS': 'HOLO · HYPERWAVE · 3 TÜRME',
  'TOWERS {code}': 'TÜRME {code}',
  'Grow new towers': 'Neue Türme wachsen lassen',
  'LONG LIVE': 'LANG LEBE',
  'YOU*': 'DU*',
  'fell? the king feels bad': 'Sturz? dem König tut’s leid',
  PLAY: 'LOS',
  'Play it deep, in 3D': 'Räumlich spielen, in 3D',
  'Play it flat, in 2D': 'Flach spielen, in 2D',
  '3 TOWERS': '3 TÜRME',
  '1 PLAYER': '1 SPIELER',
  '*the rings slow down every time you fall': '*mit jedem Sturz rollen die Ringe langsamer',

  // While it goes.
  TOWER: 'TURM',
  SCORE: 'PUNKTE',
  PITY: 'MITLEID',
  PRISM: 'PRISMA',
  'Look flat': 'Flach ansehen',
  'Look deep': 'Räumlich ansehen',
  'Sound on': 'Ton an',
  'Sound off': 'Ton aus',
  Scorecard: 'Punktekarte',
  CARD: 'KARTE',
  '← → run · ↑ ↓ climb · space jump ·': '← → laufen · ↑ ↓ klettern · Leertaste springen ·',
  'reach the crown': 'hol dir die Krone',
  'Run left': 'Nach links laufen',
  'Run right': 'Nach rechts laufen',
  'Climb up': 'Hochklettern',
  'Climb down': 'Runterklettern',
  Jump: 'Springen',
  JUMP: 'SPRUNG',
  'Run and climb': 'Laufen und klettern',

  // What the king says.
  'the king noticed.': 'der König hat es gemerkt.',
  'the king feels sorry for you.': 'du tust dem König leid.',
  'the king softened the floors.': 'der König hat die Böden gepolstert.',
  'the king is basically begging.': 'der König fleht dich praktisch an.',
  'fine. the crown comes to you.': 'na gut. die Krone kommt zu dir.',
  'PRISM! rings break on you': 'PRISMA! Ringe zerspringen an dir',

  // What clearing a tower is called.
  ABDICATED: 'ABGEDANKT',
  'LONG LIVE YOU': 'LANG LEBE DU',
  CROWNED: 'GEKRÖNT',
  PITIED: 'BEMITLEIDET',

  // The card.
  'THE CARD': 'DIE KARTE',
  FALLS: 'STÜRZE',
  POINTS: 'PUNKTE',
  '1 FALL': '1 STURZ',
  '{n} FALLS': '{n} STÜRZE',
  'A NEW BEST': 'NEUER REKORD',
  'BEST {n}': 'REKORD {n}',
  AGAIN: 'NOCH EINMAL',
  'NEW TOWERS': 'NEUE TÜRME',
  'BACK TO THE TOWER': 'ZURÜCK ZUM TURM',
} as const

export const t = tongue(GERMAN)

/** A sentence there is German for. A table of these can be handed to `t.any` safely. */
export type Said = Parameters<typeof t>[0]
