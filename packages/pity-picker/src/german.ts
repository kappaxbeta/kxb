import { tongue } from '@kxb/tongue'

export const GERMAN = {
  // On the box.
  'HYPERWAVE · HOLO · MAZE': 'HYPERWAVE · HOLO · LABYRINTH',
  'MAZE {code}': 'LEVEL {code}',
  'Grow a new maze': 'Neues Labyrinth wachsen lassen',
  'THEY FEEL': 'ES TUT',
  'BAD*': 'IHNEN LEID*',
  'caught? the glitches care': 'erwischt? sie leiden mit',
  PLAY: 'LOS',
  SWIPE: 'WISCHEN',
  '∞ MAZES': '∞ LABYRINTHE',
  '1 PLAYER': '1 SPIELER',
  '*every catch makes them a little kinder': '*jedes Mal werden sie etwas netter',

  // While it goes. In the nest and in the row of numbers there is no room for a "Labyrinth".
  SCORE: 'PUNKTE',
  '{n} lives': '{n} Leben',
  'PITY ×{n}': 'MITLEID ×{n}',
  'Sound on': 'Ton an',
  'Sound off': 'Ton aus',
  'MAZE CLEAN': 'ALLES SAUBER',
  '+1 life · a new maze grows': '+1 Leben · ein neues Labyrinth wächst',
  'a new maze grows': 'ein neues Labyrinth wächst',
  'Pity Picker maze': 'Das Labyrinth von Pity Picker',
  'SWIPE · OR ARROW KEYS': 'WISCHEN · ODER PFEILTASTEN',
  'READY?': 'BEREIT?',
  'CLEAN!': 'SAUBER!',
  'MAZE {n}': 'LEVEL {n}',
  Turn: 'Lenken',

  // How sorry they are.
  'the glitches feel bad.': 'den Glitches tut es leid.',
  'the maze is rooting for you.': 'das Labyrinth drückt dir die Daumen.',
  'they don’t want to catch you anymore.': 'sie wollen dich gar nicht mehr fangen.',
  'slower glitches': 'lahme Glitches',
  'shard magnet': 'Magnet an',
  'shy glitches': 'scheue Glitches',

  // The last card.
  'Run over': 'Runde vorbei',
  'RUN OVER': 'RUNDE VORBEI',
  MAZES: 'LEVEL',
  PITY: 'MITLEID',
  BEST: 'REKORD',
  AGAIN: 'NOCH EINMAL',
  'NEW MAZE': 'NEUES LABYRINTH',
  'the maze ran out of ideas before you did.': 'dem Labyrinth sind die Ideen ausgegangen. dir nicht.',
  'not one catch. the glitches are filing a complaint.': 'kein einziges Mal erwischt. die Glitches beschweren sich.',
  'picked clean. pity helped. pity always helps.': 'alles abgeräumt. Mitleid hat geholfen. Mitleid hilft immer.',
  'so close. the glitches are sorry, honestly.': 'so knapp. den Glitches tut es leid, ehrlich.',
  'the glitches would like to apologise.': 'die Glitches möchten sich entschuldigen.',
} as const

export const t = tongue(GERMAN)

/** A sentence there is German for. A table of these can be handed to `t.any` safely. */
export type Said = Parameters<typeof t>[0]
