import { tongue } from '@kxb/tongue'

export const GERMAN = {
  // On the box.
  'BEST {n}': 'REKORD {n}',
  WITH: 'MIT',
  'FEELINGS*': 'GEFÜHLEN*',
  'lose a ship, they go easy': 'Schiff weg? sie werden nett',
  PLAY: 'LOS',
  KEYS: 'TASTEN',
  '1 PLAYER': '1 SPIELER',
  '*every ship you lose, the invaders slow down': '*jedes verlorene Schiff bremst die Invasoren',

  // While it goes.
  score: 'Punkte',
  best: 'Rekord',
  wave: 'Welle',
  '{n} ships left|one': 'Noch {n} Schiff',
  '{n} ships left': 'Noch {n} Schiffe',
  'Sound on': 'Ton an',
  'Sound off': 'Ton aus',
  'THEY LANDED': 'SIE SIND GELANDET',
  'SHIP DOWN': 'SCHIFF WEG',
  'WAVE {n} CLEAR': 'WELLE {n} GESCHAFFT',
  'hyperwave engaged': 'Hyperwave gezündet',
  '+1 SHIP': '+1 SCHIFF',
  'Pity Invasion: the board': 'Pity Invasion: das Spielfeld',
  'Hold to fire, slide to steer': 'Halten feuert, Wischen lenkt',
  'or arrows / A D to move · space to fire': 'oder Pfeile / A D · Leertaste feuert',
  Slide: 'Lenken',
  Fire: 'Feuern',

  // How sorry they are.
  'the invaders noticed.': 'die Invasoren haben es gemerkt.',
  'the invaders feel sorry for you. triple shot.': 'du tust den Invasoren leid. Dreifachschuss.',
  'the invaders are letting you win. bubble up.': 'die Invasoren lassen dich gewinnen. Schutzblase an.',

  // The last card.
  'they landed': 'sie sind gelandet',
  'game over': 'Spiel vorbei',
  'wave {n}': 'Welle {n}',
  'best {n}': 'Rekord {n}',
  'PLAY AGAIN': 'NOCH EINMAL',
  'they did not even have to try.': 'sie mussten sich nicht mal anstrengen.',
  'they let you win and you still lost. respect.': 'sie haben dich gewinnen lassen, und du hast trotzdem verloren. Respekt.',
  'the invasion was a success. for them.': 'die Invasion war ein voller Erfolg. für die Invasoren.',
  'you slowed them down. slightly.': 'du hast sie aufgehalten. ein bisschen.',
  'the planet is grateful. mostly.': 'der Planet ist dir dankbar. größtenteils.',
  'the invaders would like to file a complaint.': 'die Invasoren möchten sich beschweren.',
} as const

export const t = tongue(GERMAN)

/** A sentence there is German for. A table of these can be handed to `t.any` safely. */
export type Said = Parameters<typeof t>[0]
