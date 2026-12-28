import { tongue } from '@kxb/tongue'

export const GERMAN = {
  // On the cover, and on the last card.
  presents: 'präsentiert',
  'a holographic bowling': 'holografisches Bowling',
  "A rainbow lane, a room that isn't there, and bumpers for anyone who needs them.": 'Eine Regenbogenbahn, ein Raum, den es nicht gibt, und Banden für alle, die sie brauchen.',
  'flick toward the pins · curl it to hook': 'zu den Pins wischen · im Bogen für Effet',
  Bowl: 'Los geht’s',
  'Bowl again': 'Noch einmal',
  'final score': 'Endstand',

  // Round the lane.
  'Bowling lane': 'Bowlingbahn',
  'pity bumpers up': 'Banden hoch',
  'Sound on': 'Ton an',
  'Sound off': 'Ton aus',
  Scoresheet: 'Punktezettel',
  'Flick toward the pins': 'Wisch zu den Pins',
  'curl the flick to hook · keys: arrows, A D aim, Q E spin, hold Space': 'im Bogen für Effet · Tasten: Pfeile, A D zielen, Q E Effet, Leertaste halten',

  // The buttons of a gamepad.
  'Step along the line': 'An der Linie entlang',
  Aim: 'Zielen',
  'Hold for power, let go to bowl': 'Halten für Kraft, loslassen zum Werfen',
  'Aim left': 'Nach links zielen',
  'Aim right': 'Nach rechts zielen',
  'Spin left': 'Effet links',
  'Spin right': 'Effet rechts',

  // What the room says after a ball.
  '{n} in a row': '{n} am Stück',
  'who are you': 'wer bist du',
  tidy: 'sauber',
  'cleaned up': 'aufgeräumt',
  'nice pickup': 'schön abgeräumt',
  Gutter: 'Rinne',
  'pity bumpers up for the next ball': 'aus Mitleid: Banden hoch beim nächsten Wurf',
  Nothing: 'Nichts',
  'not one': 'kein einziger',
  'the pins felt that': 'das haben die Pins gespürt',
  'a breeze, at most': 'höchstens ein Lüftchen',
  'so close': 'so knapp',
  'one left, of course': 'einer bleibt, klar',
  'that one pin': 'dieser eine Pin',

  // And after the last one.
  'Unreasonable.': 'Nicht mehr normal.',
  'A real bowler.': 'Bowling im Blut.',
  'Respectable.': 'Respektabel.',
  'Not bad at all.': 'Gar nicht schlecht.',
  'There were moments.': 'Es gab Momente.',
  'A pity score. Again?': 'Mitleidspunkte. Noch mal?',
} as const

export const t = tongue(GERMAN)
