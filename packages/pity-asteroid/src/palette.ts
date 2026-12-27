/**
 * The colours, shared by the canvas and the cover's CSS.
 *
 * Vaporwave is five pastels turned up until they hum - pink, aqua, mint,
 * lilac, and a yellow nobody asked for - on an indigo that is nearly black.
 * Each thing on the field owns one of them, so a shape is readable by colour
 * before it is readable by outline: big rocks are lilac, middling ones pink,
 * small ones aqua, your shots yellow, and whatever is shooting at you mint.
 */
export const INK = {
  pink: '#ff71ce',
  aqua: '#01cdfe',
  mint: '#05ffa1',
  lilac: '#b967ff',
  sun: '#fffb96',
  peach: '#ff9e7d',
  hot: '#ff2fb9',
  deep: '#1a0b3b',
  night: '#0a0420',
  ice: '#e9fbff',
} as const

export const ROCK_INK = { 3: INK.lilac, 2: INK.pink, 1: INK.aqua } as const

/** The sky, top to bottom. */
export const SKY = ['#0a0420', '#1b0a45', '#3a0f63', '#160833'] as const

/**
 * The sun's face, top to bottom. No yellow, though the poster would have one:
 * the sun is drawn half-lit, and half-lit yellow on indigo is brown.
 */
export const SUN = ['#ff9a5c', '#ff6b7f', '#ff48a8', '#b83ddb', '#5b36e0'] as const
