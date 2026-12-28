import { tongue } from '@kxb/tongue'

/** What a game's own page says about playing together, before there is a room. */
export const GERMAN = {
  'You were sent a room. Sign in and open the link again to join it.':
    'Jemand hat dir einen Raum geschickt. Melde dich an und öffne den Link noch einmal, dann bist du dabei.',
  'Sign in to play with friends.': 'Melde dich an, um mit Freunden zu spielen.',
  'It takes at least two of you.': 'Ihr müsst mindestens zu zweit sein.',
  'It takes at least three of you.': 'Ihr müsst mindestens zu dritt sein.',
  'Open a room and send the link.': 'Öffne einen Raum und verschick den Link.',
  'Sign in to open a room.': 'Melde dich an, um einen Raum zu öffnen.',
} as const

export const t = tongue(GERMAN)
