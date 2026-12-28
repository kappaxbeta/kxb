import { tongue } from '@kxb/tongue'

/** What goes wrong with a save or a room, as a game shows it to the player. */
export const GERMAN = {
  'That save is gone.': 'Dieser Spielstand ist weg.',
  Untitled: 'Ohne Titel',
  You: 'Du',
  'Player {n}': 'Spieler {n}',
  'This browser has no room for that save. Sign in to keep it with your account, or download it.':
    'Dieser Browser hat keinen Platz für den Spielstand. Melde dich an, um ihn mit deinem Konto zu behalten, oder lade ihn herunter.',
  'This browser would not let go of that save.': 'Dieser Browser wollte den Spielstand nicht hergeben.',
  'Sign in to keep saves with your account.': 'Melde dich an, um Spielstände mit deinem Konto zu behalten.',
  'That save could not be read: {why}': 'Der Spielstand ließ sich nicht lesen: {why}',
  'Your saves could not be read: {why}': 'Deine Spielstände ließen sich nicht lesen: {why}',
  'That save could not be deleted: {why}': 'Der Spielstand ließ sich nicht löschen: {why}',
  'The save did not get through.': 'Das Speichern hat nicht geklappt.',
  'The save did not get through: {why}': 'Das Speichern hat nicht geklappt: {why}',
  'Sign in to play with somebody else.': 'Melde dich an, um mit jemandem zu spielen.',
  'Too many visitors from here at once. Try again in a while.': 'Gerade zu viele Besucher von hier. Versuch es später noch einmal.',
  'The gate cannot let visitors in right now. Try again in a moment.': 'Das Tor kann gerade niemanden hereinlassen. Versuch es gleich noch einmal.',

  // What the database says about a save: supabase/migrations/20270313000000.
  'Sign in to keep a save with your account.': 'Melde dich an, um einen Spielstand mit deinem Konto zu behalten.',
  'That save is too big to keep.': 'Dieser Spielstand ist zu groß.',
  'You have 40 saves. Delete one to make room.': 'Du hast 40 Spielstände. Lösch einen, um Platz zu machen.',
  'This save was changed somewhere else meanwhile.': 'Dieser Spielstand wurde inzwischen woanders geändert.',
  'Sign in to open a shared save.': 'Melde dich an, um einen geteilten Spielstand zu öffnen.',
  'No save has that code.': 'Zu diesem Code gibt es keinen Spielstand.',
  'Both chairs in that save are taken.': 'Beide Plätze in diesem Spielstand sind besetzt.',
} as const

export const t = tongue(GERMAN)
