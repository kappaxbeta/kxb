import { tongue } from '@kxb/tongue'

export const GERMAN = {
  // On the box.
  'VAPORWAVE · NEON · SEASIDE': 'VAPORWAVE · NEON · AM MEER',
  'BEST {n}': 'REKORD {n}',
  FISH: 'FISCHE',
  'THAT LET': 'LASSEN DICH',
  'YOU WIN*': 'GEWINNEN*',
  'they jump right in': 'sie springen selbst rein',
  PLAY: 'SPIELEN',
  'ONE BUTTON': 'EINE TASTE',
  '1 PLAYER': '1 SPIELER',
  '*after three of them got away': '*wenn dir drei entwischt sind',

  // Over the sea.
  score: 'Punkte',
  best: 'Rekord',
  night: 'Nacht',
  '{n} lures left': 'Köder übrig: {n}',
  'Sound on': 'Ton an',
  'Sound off': 'Ton aus',
  '{n}% of the daylight left': 'Noch {n} % Tageslicht',
  '{n} · enough for tonight': '{n} · genug für heute',
  'bucket {n} / {quota}': 'Eimer {n} / {quota}',
  'Pity Fishing: the pier and the sea': 'Pity Fishing: der Steg und das Meer',

  // The one button.
  'LET GO': 'LOSLASSEN',
  PULL: 'ZIEHEN',
  'HOLD TO CAST': 'HALTEN ZUM AUSHOLEN',
  'LET GO TO THROW': 'LOSLASSEN ZUM WERFEN',
  'LET GO TO SINK, HOLD TO REEL': 'LOSLASSEN: TIEFER, HALTEN: HOCH',
  'HOLD TO PULL IT IN': 'HALTEN ZUM EINHOLEN',
  'Cast, hook, and hold to reel in': 'Auswerfen, anhauen, halten zum Einholen',
  'The same, on the trigger': 'Dasselbe am Abzug',

  // What happens.
  RUN: 'FLUCHT',
  ZAP: 'BZZT',
  'IT LEFT': 'IST WEG',
  SNAP: 'GERISSEN',
  'that was the last lure': 'das war der letzte Köder',
  ENOUGH: 'REICHT',
  'fish on until the sun is down': 'weiterangeln, bis die Sonne weg ist',
  'LAST LIGHT': 'LETZTES LICHT',
  'land it and it counts': 'hol ihn raus, dann zählt er',
  'NIGHT {n} DONE': 'NACHT {n} GESCHAFFT',
  'somebody left a spare lure': 'jemand hat einen Köder liegen lassen',
  'the sea is a bit deeper tomorrow': 'morgen ist das Meer etwas tiefer',
  SUNSET: 'SONNE WEG',
  '{n} short, and it cost a lure': '{n} zu wenig, und ein Köder ist futsch',

  // What there is to catch.
  'NEON TETRA': 'NEONSALMLER',
  'a real fish. look it up.': 'den gibt es wirklich. schlag nach.',
  ANGELFISH: 'ENGELFISCH',
  'it forgives you already.': 'er hat dir schon verziehen.',
  'MALL KOI': 'KAUFHAUS-KOI',
  'escaped from a fountain in 1994.': '1994 aus einem Springbrunnen geflohen.',
  PUFFER: 'KUGELFISCH',
  'takes everything personally.': 'nimmt alles persönlich.',
  'LASER RAY': 'LASERROCHEN',
  'you caught some rays.': 'den hast du wohl gerochen.',
  'LANTERN FISH': 'LATERNENFISCH',
  'left a light on for you.': 'hat dir ein Licht angelassen.',
  'SYNTH MARLIN': 'SYNTH-MARLIN',
  'eighty minutes of saxophone.': 'achtzig Minuten Saxofon.',
  'VHS TAPE': 'VHS-KASSETTE',
  'be kind. rewind.': 'bitte zurückspulen. danke.',
  'MARBLE BUST': 'MARMORBÜSTE',
  'very quiet. good listener.': 'sehr still. kann gut zuhören.',
  'it jumped in by itself.': 'von selbst reingesprungen.',
  '{n} in a row': '{n} hintereinander',

  // The windows nobody closed. They are narrow, so these stay short.
  'SEA.EXE': 'MEER.EXE',
  'not responding': 'reagiert nicht',
  '(it is calm)': '(es ist ruhig)',
  MALL: 'KAUFHAUS',
  'closed in 1996': 'zu seit 1996',
  'please swim on': 'schwimm weiter',
  WARNING: 'WARNUNG',
  'you are deep': 'ganz schön tief',
  '[ ok ]': '[ ok ]',

  // The last card.
  'out of lures': 'keine Köder mehr',
  'night {n}': 'Nacht {n}',
  'best {n}': 'Rekord {n}',
  'PLAY AGAIN': 'NOCH EINMAL',

  // What the fish think.
  'the fish noticed. they pull softer.': 'die Fische haben es gemerkt. sie ziehen sanfter.',
  'the fish feel sorry for you. they come to the hook.': 'den Fischen tust du leid. sie kommen zum Haken.',
  'the fish are letting you win. mind the bucket.': 'die Fische lassen dich gewinnen. Vorsicht am Eimer.',
  'the fish would like to know if you are ok.': 'die Fische wüssten gern, ob es dir gut geht.',
  'they jumped into the bucket and it still was not enough.': 'sie sind in den Eimer gesprungen, und es hat trotzdem nicht gereicht.',
  'the sea is very big. you got it wet.': 'das Meer ist sehr groß. du hast es nass gemacht.',
  'a nice evening out. the fish thought so too.': 'ein schöner Abend. fanden die Fische auch.',
  'the bucket is heavy. the fish are impressed.': 'der Eimer ist schwer. die Fische sind beeindruckt.',
  'the sea would like some of those back.': 'das Meer hätte gern ein paar davon zurück.',
} as const

export const t = tongue(GERMAN)
