import { tongue } from '@kxb/tongue'

export const GERMAN = {
  // On the box.
  'NEON · NEVER ENDS · SOME PITY': 'NEON · ENDLOS · ETWAS MITLEID',
  NOBODY: 'KEINER',
  STAYS: 'BLEIBT',
  ALONE: 'ALLEIN',
  '1 PLAYER': '1 SPIELER',
  'Which puzzle': 'Welches Rätsel',
  'The one before': 'Das davor',
  'The one after': 'Das danach',
  'GO ON': 'WEITER',
  'GO IN': 'HINEIN',
  'They are all standing on their own.': 'Noch stehen alle allein herum.',
  '{n} solved, all by yourself.': '{n} gelöst, ganz allein.',
  '{n} solved, with a little pity.': '{n} gelöst, mit etwas Mitleid.',
  '{n} solved, {helped} of them with a little pity.': '{n} gelöst, {helped} davon mit etwas Mitleid.',
  'This browser cannot draw in 3D, and this game is mostly that.': 'Dieser Browser kann kein 3D, und daraus besteht dieses Spiel fast ganz.',

  // Round the room.
  'PUZZLE {no}': 'RÄTSEL {no}',
  '{n} tilt': '{n} Zug',
  '{n} tilts': '{n} Züge',
  'takes {n}': 'braucht {n}',
  '{n} of {all} are not alone': '{n} von {all} sind nicht allein',
  Menu: 'Menü',
  UNDO: 'ZURÜCK',
  RESTART: 'NOCHMAL',
  PITY: 'MITLEID',
  'TILT IT AWAY FROM YOU': 'KIPP VON DIR WEG',
  'TILT IT TO THE RIGHT': 'KIPP NACH RECHTS',
  'TILT IT TOWARDS YOU': 'KIPP ZU DIR HIN',
  'TILT IT TO THE LEFT': 'KIPP NACH LINKS',
  'No way out from here. Take back one.': 'Von hier geht es nicht weiter. Nimm einen Zug zurück.',
  'No way out from here. Take back {n}.': 'Von hier geht es nicht weiter. Nimm {n} Züge zurück.',

  // Said once each.
  'Swipe, or use the arrow keys. The room tilts and everybody slides.': 'Wisch oder nimm die Pfeiltasten. Der Raum kippt, und alle rutschen.',
  'Whoever stops next to somebody holds on. Get all of them into one huddle.': 'Wer neben jemandem stehen bleibt, hält sich fest. Bring alle in ein Knäuel.',
  'You can take back as many tilts as you like.': 'Du kannst so viele Züge zurücknehmen, wie du willst.',
  'Water. Nobody stops there, and nobody swims.': 'Wasser. Da bleibt niemand stehen, und schwimmen kann hier keiner.',
  'The one with the bag is screwed to the floor. Whoever holds on to it stays there too.': 'Die Figur mit der Tasche ist festgeschraubt. Wer sich an ihr festhält, bleibt auch da.',
  'Somebody fell in. We put them back and said nothing.': 'Da ist wer reingefallen. Wir haben ihn zurückgestellt und nichts gesagt.',
  'Splash. They would rather not talk about it.': 'Platsch. Darüber möchte hier niemand reden.',
  'That was the water. Everybody pretends it was not.': 'Das war das Wasser. Alle tun so, als wäre nichts gewesen.',

  // On finding out that there is somebody.
  'oh. hello': 'oh. hallo',
  'you too?': 'du auch?',
  hi: 'hi',
  'is this seat taken': 'ist hier noch frei',
  'cold hands': 'kalte Hände',
  finally: 'endlich',
  'stay a bit': 'bleib noch',
  'nice wheels': 'schicke Rollen',

  // When nobody is alone.
  Solved: 'Gelöst',
  'NOBODY IS ALONE': 'NIEMAND IST ALLEIN',
  'In {n} tilt, with a little pity. That is what it is for.': 'In {n} Zug, mit etwas Mitleid. Dafür ist es da.',
  'In {n} tilts, with a little pity. That is what it is for.': 'In {n} Zügen, mit etwas Mitleid. Dafür ist es da.',
  'In {n} tilt. It cannot be done in fewer.': 'In {n} Zug. Weniger geht nicht.',
  'In {n} tilts. It cannot be done in fewer.': 'In {n} Zügen. Weniger geht nicht.',
  'In {n} tilts. It can be done in {par}, but who is counting.': 'In {n} Zügen. Es geht auch in {par}, aber wer zählt schon mit.',

  // The menu.
  MENU: 'MENÜ',
  'HOW IT WORKS': 'SO GEHT’S',
  'SOUND: ON': 'TON: AN',
  'SOUND: OFF': 'TON: AUS',
  'LEAVE THEM, NEXT ONE': 'LASS SIE STEHEN, WEITER',
  COVER: 'TITELBILD',
  Close: 'Schließen',
  'HOW.TXT': 'HILFE.TXT',
  'How it works': 'So geht’s',
  'Swipe, or use the arrow keys. The room tilts, and everybody slides until something stops them.':
    'Wisch oder nimm die Pfeiltasten. Der Raum kippt, und alle rutschen, bis etwas sie aufhält.',
  'Whoever comes to rest next to somebody holds on, and from then on they slide as one. When all of them are one huddle, nobody is alone and the room is done.':
    'Wer neben jemandem zum Stehen kommt, hält sich fest, und ab da rutschen sie zusammen. Sind alle ein einziges Knäuel, ist niemand mehr allein und der Raum geschafft.',
  'Every room has a way, and somebody has checked. PITY shows you the next tilt, or how many to take back.':
    'Jeder Raum ist lösbar, das hat jemand nachgeprüft. MITLEID zeigt dir den nächsten Zug oder wie viele du zurücknehmen musst.',
  'They never run out, and number twelve is the same for everybody. Keys: Z takes one back, R starts over, H is pity.':
    'Die Räume gehen nie aus, und Nummer zwölf ist für alle gleich. Tasten: Z nimmt einen Zug zurück, R fängt von vorn an, H ist Mitleid.',

  // On a gamepad.
  'Tilt the floor': 'Boden kippen',
  'Take one back': 'Einen Zug zurück',
  'Ask for pity': 'Um Mitleid bitten',
  'Start this one over': 'Von vorn anfangen',
} as const

export const t = tongue(GERMAN)

/** A sentence there is German for. A table of these can be handed to `t.any` safely. */
export type Said = Parameters<typeof t>[0]
