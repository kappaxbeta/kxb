/**
 * Sympathy cards: what the court gives to whoever it liked least.
 *
 * Each one is a thing you do in a later case, not a number that goes up by
 * itself, so losing hands you a decision. `when` is the part of a case it can
 * be played in; what it does is ../rules/play and ../rules/tally.
 */
export const CARDS = ['mum', 'lawyer', 'note', 'twice', 'tissues', 'damages', 'gag'] as const
export type Card = (typeof CARDS)[number]

type Face = {
  name: string
  does: string
  /** What the room is told, after a name: a caption and not a sentence, so it fits YOU as well as Ann. */
  played: string
  when: 'writing' | 'voting'
}

export const FACES: Record<Card, Face> = {
  mum: { name: 'YOUR MUM', does: 'Your mum is in the gallery. Your excuse starts with one vote, from her.', played: 'mum in the gallery', when: 'writing' },
  lawyer: { name: 'A LAWYER, SORT OF', does: 'Three ways to begin your excuse, whispered in your ear.', played: 'lawyer present', when: 'writing' },
  note: { name: 'DOCTOR’S NOTE', does: 'When time runs out, you get 30 seconds more. Everybody has to wait for you.', played: 'doctor’s note', when: 'writing' },
  twice: { name: 'SECOND OPINION', does: 'Hand in two excuses. The votes for both are yours.', played: 'second opinion', when: 'writing' },
  gag: { name: 'OBJECTION!', does: 'Whoever is in the lead gets only 40 letters.', played: 'objection', when: 'writing' },
  damages: { name: 'EMOTIONAL DAMAGES', does: 'Every vote you get in this case is worth two points.', played: 'suing for damages', when: 'writing' },
  tissues: { name: 'BOX OF TISSUES', does: 'You cry while you vote. Your vote counts twice.', played: 'crying in the jury box', when: 'voting' },
}

export const isCard = (raw: unknown): raw is Card => (CARDS as readonly unknown[]).includes(raw)
