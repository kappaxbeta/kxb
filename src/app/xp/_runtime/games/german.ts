import { tongue } from '@kxb/tongue'

/** What the adapters in this folder say themselves: opening the café, the house and the market. */
export const GERMAN = {
  'Opening the café…': 'Das Café macht auf …',
  'Opening the house…': 'Das Haus geht auf …',
  'Going outside…': 'Es geht nach draußen …',
  'The café and the house are rooms of a space. Open this one from inside yours.':
    'Café und Haus sind Räume eines Space. Öffne sie in deinem.',
  'That did not open. Try again in a moment.': 'Das ging nicht auf. Versuch es gleich noch einmal.',
  'The café, the house and the garden are switched off for this space.':
    'Café, Haus und Garten sind in diesem Space ausgeschaltet.',
  'This market is not attached to a space.': 'Dieser Markt gehört zu keinem Space.',
  'This space has no market.': 'Dieser Space hat keinen Markt.',
  'Scan to visit this village': 'Scann den Code, um dieses Dorf zu besuchen',
} as const

export const t = tongue(GERMAN)
