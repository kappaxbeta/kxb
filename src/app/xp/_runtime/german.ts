import { tongue } from '@kxb/tongue'

/**
 * What the runtime says itself while a level is played: the lines of the
 * ticker, and the panel in a headset. The page's own words are in
 * `@/app/i18n/xp`; these are here because most are said from inside a frame.
 */
export const GERMAN = {
  // The ticker.
  'out of ammo': 'keine Munition mehr',
  'kick off': 'Anpfiff',
  'back to the start': 'zurück zum Start',
  'you caught somebody': 'jemanden erwischt',
  '{name} is back': '{name} ist wieder da',
  'rolled {n}': '{n} gewürfelt',
  'the dice did not reach the table': 'Der Wurf kam nicht am Tisch an',
  'you are {side}': 'du bist {side}',
  'the table did not hear you': 'Der Tisch hat dich nicht gehört',
  'that did not reach the table': 'Das kam nicht am Tisch an',
  'nobody here can hold a meeting': 'Hier kann niemand eine Versammlung abhalten',
  'the meeting did not reach the room': 'Die Versammlung hat den Raum nicht erreicht',
  'there is nowhere to take anything from here': 'Von hier aus gibt es nichts zu holen',
  'took {n} from {name}': '{n} von {name} geholt',
  'that did not reach anybody': 'Das hat niemanden erreicht',
  somebody: 'jemandem',
  'checkpoint {n}': 'Checkpoint {n}',

  // The corner of the screen.
  'round {at} / {of}': 'Runde {at} / {of}',
  'round {n}': 'Runde {n}',
  'you · {side}': 'du · {side}',
  'rolled {n}|after the name of a side': 'würfelt {n}',
  over: 'vorbei',
  'the run is done': 'die Runde ist zu Ende',
  You: 'Du',

  // The panel in a headset, which is all capitals.
  'DOWN {n}': 'AM BODEN {n}',
  SOMEBODY: 'JEMAND',
  'YOUR TURN': 'DU BIST DRAN',
  "{name}'S TURN": '{name} IST DRAN',
  '{name} ROLLED {n}': '{name} WÜRFELT {n}',
  'SCORE {n}': 'PUNKTE {n}',
  'FULL TIME': 'ABPFIFF',
  'HP {n}': 'LP {n}',
  'AMMO {n}': 'MUNITION {n}',
  CONTROLS: 'STEUERUNG',
  'thumbstick   move': 'Stick   bewegen',
  '{button}   jump': '{button}   springen',
  '{does} — no button left for this': '{does}: dafür ist keine Taste mehr frei',
  'A (right)': 'A (rechts)',
  'B (right)': 'B (rechts)',
  'X (left)': 'X (links)',
  'Y (left)': 'Y (links)',
  'right trigger': 'rechter Trigger',
  'left trigger': 'linker Trigger',
  'left grip': 'linker Griff',
  'right grip': 'rechter Griff',

  // Instead of the game, when it cannot start here.
  'This game is called “{game}”, and nothing here knows what that is. The document is fine; this deployment cannot run it.':
    'Dieses Spiel heißt „{game}“, und hier weiß niemand, was das ist. Das Dokument ist in Ordnung, nur ausführen lässt es sich hier nicht.',
  '{name} is played with other people, so it needs to know who you are. Sign in, or open it from an invite link.':
    '{name} spielt man mit anderen, darum muss es wissen, wer du bist. Melde dich an oder öffne es über einen Einladungslink.',
  '{name} needs something this page cannot give it: {needs}.': '{name} braucht etwas, das diese Seite nicht bieten kann: {needs}.',
  'The sketch hit an error. Tap to dismiss.': 'Im Sketch ist ein Fehler aufgetreten. Zum Schließen antippen.',
} as const

export const t = tongue(GERMAN)
