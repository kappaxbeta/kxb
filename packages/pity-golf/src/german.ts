import { tongue } from '@kxb/tongue'

/** The hole you play is a Bahn, the hole in the ground is a Loch. */
export const GERMAN = {
  // On the box.
  'NEON · SUNSET · 9 HOLE': 'NEON · ABENDROT · 9 BAHNEN',
  'COURSE {code}': 'PLATZ {code}',
  'Grow a new course': 'Neuen Platz wachsen lassen',
  MERCY: 'MITLEID',
  'INCLUDED*': 'INKLUSIVE*',
  'missed? the hole cares': 'daneben? das Loch fühlt mit',
  PLAY: 'SPIELEN',
  TOUCH: 'TOUCH',
  '9 HOLES': '9 BAHNEN',
  '1 PLAYER': '1 SPIELER',
  '*the cup grows every time you miss': '*mit jedem Fehlschlag wächst das Loch',

  // Over the game.
  HOLE: 'BAHN',
  'PAR {par} · STROKE': 'PAR {par} · SCHLAG',
  E: '±0',
  PITY: 'MITLEID',
  'Map of the hole': 'Plan der Bahn',
  MAP: 'PLAN',
  'Sound on': 'Ton an',
  'Sound off': 'Ton aus',
  Scorecard: 'Scorekarte',
  CARD: 'KARTE',
  'pull back from the ball and let go · drag elsewhere to look round': 'vom Ball zurückziehen und loslassen · woanders ziehen zum Umsehen',
  'hole {n} · par {par}': 'Bahn {n} · Par {par}',
  'round over': 'Runde vorbei',
  'Turn, and set the power': 'Drehen und Kraft einstellen',
  'Fine aim, and tilt the view': 'Fein zielen und Blick neigen',
  Putt: 'Putten',
  Map: 'Plan',

  // What the hole says.
  'the hole noticed.': 'das Loch hat es gemerkt.',
  'the hole feels sorry for you.': 'dem Loch tust du leid.',
  'the hole is trying its best.': 'das Loch gibt sein Bestes.',
  'the hole is basically begging.': 'das Loch bettelt quasi schon.',
  'fine. the hole comes to you.': 'na gut. das Loch kommt zu dir.',
  'the void took it. +1': 'die Leere hat ihn. +1',
  ALBATROSS: 'ALBATROS',
  'DOUBLE BOGEY': 'DOPPELBOGEY',

  // On the card.
  'SUNSET LEGEND': 'ABENDROT-LEGENDE',
  'SMOOTH OPERATOR': 'GANZ GESCHMEIDIG',
  AESTHETIC: 'ÄSTHETISCH',
  'GENTLY PITIED': 'SANFT BEMITLEIDET',
  'THE HOLES WEPT FOR YOU': 'DIE LÖCHER HABEN UM DICH GEWEINT',
  'ROUND OVER · COURSE {code}': 'RUNDE VORBEI · PLATZ {code}',
  YOU: 'DU',
  TOTAL: 'GESAMT',
  'SAME COURSE': 'GLEICHER PLATZ',
  'NEW COURSE': 'NEUER PLATZ',
  'BACK TO IT': 'WEITER',
  'LINK COPIED': 'LINK KOPIERT',
  'COPY LINK': 'LINK KOPIEREN',
} as const

export const t = tongue(GERMAN)
