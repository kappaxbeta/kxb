/**
 * The colours, shared by the canvas, the drawings and the stylesheet's own copy.
 *
 * Neo-vaporwave: the old five pastels, cleaned and lit from inside. Less worn
 * tape, more polished pearl - the cards are pale and glossy, the room behind
 * them is a dusk that never finishes, and everything drawn is a sticker with
 * one dark outline so it still reads at the size of a thumbnail.
 */
export const INK = {
  night: '#12082b',
  plum: '#2a1157',
  line: '#1c0f3d',
  violet: '#8b5cff',
  magenta: '#ff3ea5',
  coral: '#ff8a6b',
  butter: '#ffe29a',
  aqua: '#5ce1ff',
  mint: '#8dffd8',
  pearl: '#f7efff',
} as const

/** Paint by name: the gradients in ./defs, for `fill`. */
export const PAINT = {
  pink: 'url(#pd-pink)',
  aqua: 'url(#pd-aqua)',
  gold: 'url(#pd-gold)',
  mint: 'url(#pd-mint)',
  violet: 'url(#pd-violet)',
  pearl: 'url(#pd-pearl)',
  chrome: 'url(#pd-chrome)',
  sunset: 'url(#pd-sunset)',
  marble: 'url(#pd-marble)',
  dark: 'url(#pd-dark)',
} as const
