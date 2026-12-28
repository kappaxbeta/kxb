import { tongue } from '@kxb/tongue'

export const GERMAN = {
  // The cover.
  'Run, flap and slide through a jungle that grows as you go. Catch aura balls: a full charge catches you.': 'Renn, flatter und rutsch durch einen Dschungel, der vor dir wächst. Fang Aurakugeln: Eine volle Ladung fängt dich auf.',
  'Your Kappa:': 'Dein Kappa:',
  'is hatching…': 'schlüpft gerade …',
  'did not hatch. Tap the egg to try again.': 'ist nicht geschlüpft. Tipp das Ei noch einmal an.',
  RUN: 'LOS',
  Best: 'Rekord',
  '{n} balls': '{n} Kugeln',
  '{n} balls|one': '{n} Kugel',
  'This browser cannot draw in 3D, and this game is mostly that.': 'Dieser Browser kann kein 3D, und dieses Spiel ist fast nur das.',

  // The colours, for whoever hears the eggs instead of seeing them.
  red: 'rot',
  orange: 'orange',
  gold: 'gold',
  toxic: 'giftgrün',
  green: 'grün',
  mint: 'mintgrün',
  frost: 'eisweiß',
  blue: 'blau',
  purple: 'lila',
  pink: 'pink',
  choco: 'schokobraun',
  midnight: 'nachtschwarz',

  // Where you are.
  'Morning Canopy': 'Morgenwald',
  'The Falls': 'Wasserfälle',
  'Sunset Ruins': 'Abendruinen',
  'Glow Night': 'Leuchtnacht',

  // On the way.
  'new best!': 'neuer Rekord!',
  'best {n} m': 'Rekord {n} m',
  '{n} of {all} aura charges, {balls} balls': '{n} von {all} Aura-Ladungen, Kugeln: {balls}',
  'Sound on': 'Ton an',
  'Sound off': 'Ton aus',
  Pause: 'Pause',
  steer: 'lenken',
  SPACE: 'LEERTASTE',
  'jump, again to flap, hold to glide': 'springen, noch mal zum Flattern, halten zum Gleiten',
  slide: 'rutschen',
  'Drag to steer': 'Ziehen zum Lenken',
  'Flick up to jump, again to flap, keep holding to glide': 'Nach oben wischen zum Springen, noch mal zum Flattern, halten zum Gleiten',
  'Flick down to slide': 'Nach unten wischen zum Rutschen',
  PAUSED: 'PAUSE',
  'KEEP RUNNING': 'WEITERLAUFEN',
  'Change Kappa': 'Anderer Kappa',
  'NEW BEST': 'NEUER REKORD',
  'every metre from here is new': 'ab hier ist jeder Meter neu',
  'AURA SAVE': 'AURA RETTET',
  '{n} left': 'noch {n}',
  'that was the last one': 'das war die letzte',
  'AURA CHARGED': 'AURA GELADEN',
  'it catches one fall': 'fängt einen Sturz auf',

  // The end of it.
  'New best': 'Neuer Rekord',
  '{name} got': '{name} schaffte',
  'The jungle is telling stories about you.': 'Der Dschungel erzählt sich Geschichten über dich.',
  'All the way through the night, and out again.': 'Einmal durch die Nacht und wieder raus.',
  'You ran until the fireflies came out.': 'Du bist gerannt, bis die Glühwürmchen kamen.',
  'You saw the sun set on the ruins.': 'Du hast die Sonne über den Ruinen untergehen sehen.',
  'You made it to the falls.': 'Du hast es bis zu den Wasserfällen geschafft.',
  'The canopy knows your name now.': 'Die Baumkronen kennen jetzt deinen Namen.',
  'Every dragon falls off something first.': 'Jeder Drache fällt erst mal irgendwo runter.',
  'Aura balls': 'Aurakugeln',
  'Best run': 'Bester Lauf',
  'Most balls': 'Meiste Kugeln',
  'RUN AGAIN': 'NOCH EINMAL',

  // The gamepad.
  Steer: 'Lenken',
  'Jump, and hold to glide': 'Springen, halten zum Gleiten',
  Duck: 'Ducken',
} as const

export const t = tongue(GERMAN)

/** English says "1 balls", and German cannot. */
export const balls = (n: number): string => (n === 1 ? t('{n} balls|one', { n }) : t('{n} balls', { n }))
