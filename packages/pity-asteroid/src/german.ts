import { tongue } from '@kxb/tongue'

export const GERMAN = {
  // On the box.
  'BEST {n}': 'REKORD {n}',
  ROCKS: 'STEINE',
  WITH: 'MIT',
  'FEELINGS*': 'GEFÜHLEN*',
  'they go around you': 'sie weichen dir aus',
  PLAY: 'SPIELEN',
  TOUCH: 'TOUCH',
  KEYS: 'TASTEN',
  '1 PLAYER': '1 SPIELER',
  '*lose a ship and the rocks go easy on you': '*verlierst du ein Schiff, schonen dich die Steine',

  // Over the field.
  score: 'Punkte',
  best: 'Rekord',
  wave: 'Welle',
  '{n} ships left': 'Schiffe übrig: {n}',
  'Sound on': 'Ton an',
  'Sound off': 'Ton aus',
  WARP: 'WARP',
  '+1 SHIP': '+1 SCHIFF',
  'SHIP DOWN': 'SCHIFF HIN',
  'WAVE {n} CLEAR': 'WELLE {n} GESCHAFFT',
  'more rocks are on their way': 'weitere Steine sind unterwegs',
  'Pity Asteroid: the field': 'Pity Asteroid: das Spielfeld',

  // How to fly.
  'Arrows to fly, space to fire': 'Pfeile fliegen, Leertaste feuert',
  'down to warp · or point, left click to fire, right click to burn': 'runter für Warp · oder zielen, Linksklick feuert, Rechtsklick gibt Schub',
  'Left thumb flies, right thumb fires': 'Links fliegen, rechts feuern',
  'push past the ring to burn': 'über den Ring hinaus gibt es Schub',
  'Left and right turn, {fire} fires': 'Links und rechts dreht, {fire} feuert',
  'Stick to fly, {fire} to fire': 'Stick fliegt, {fire} feuert',
  'up to burn · down or {warp} to warp': 'hoch für Schub · runter oder {warp} für Warp',
  'push it all the way or {burn} to burn · {warp} to warp': 'ganz durchdrücken oder {burn} für Schub · {warp} für Warp',
  'Point the ship, push further to burn': 'Schiff drehen, weiter drücken für Schub',
  Fire: 'Feuern',
  Burn: 'Schub',
  Warp: 'Warp',

  // The last card.
  'game over': 'Spiel vorbei',
  'wave {n}': 'Welle {n}',
  'best {n}': 'Rekord {n}',
  'PLAY AGAIN': 'NOCH EINMAL',

  // What the rocks think.
  'the rocks noticed. they slow down.': 'die Steine haben es gemerkt. sie werden langsamer.',
  'the rocks feel sorry for you. they steer around.': 'den Steinen tust du leid. sie weichen dir aus.',
  'the rocks are letting you win. bubble up.': 'die Steine lassen dich gewinnen. Schutzblase an.',
  'the rocks would like to know if you are ok.': 'die Steine wüssten gern, ob es dir gut geht.',
  'they went around you and you still hit one. respect.': 'sie sind dir ausgewichen, und du hast trotzdem einen erwischt. Respekt.',
  'space is very big. you found the rocks.': 'das All ist sehr groß. du hast die Steine gefunden.',
  'slightly less gravel out there. thank you.': 'etwas weniger Schotter da draußen. danke.',
  'the belt is thinner. the rocks are impressed.': 'der Gürtel ist dünner geworden. die Steine sind beeindruckt.',
  'the rocks would like to speak to your manager.': 'die Steine möchten bitte den Geschäftsführer sprechen.',
} as const

export const t = tongue(GERMAN)
