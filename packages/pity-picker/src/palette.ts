/**
 * The colours, shared by the canvas and the cover's CSS so both draw the same
 * pink.
 *
 * Pity golf's vaporwave list - hot pink, cyan, violet, sunset orange, on a
 * near-black indigo - with a mint added, because four glitches and a prism
 * need five colours that never get mistaken for each other.
 */
export const NEON = {
  pink: '#ff3fd2',
  cyan: '#36e6ff',
  violet: '#b06bff',
  orange: '#ff9a3d',
  mint: '#5bffcf',
  sun: '#fff36b',
  glow: '#ffae5c',
  ice: '#d7fbff',
}

export const VOID = {
  zenith: '#05011a',
  high: '#2b0a5e',
  horizon: '#ff3f9e',
  deep: '#12062e',
  floor: '#0a0320',
  /** The glass the maze is drawn on. */
  panel: 'rgba(9, 3, 28, 0.84)',
}

/** A fully saturated colour by hue, for everything that cycles the rainbow. */
export const hsl = (hue: number, light = 62, alpha = 1): string =>
  `hsla(${((hue % 360) + 360) % 360}, 100%, ${light}%, ${alpha})`

/**
 * The hue of a spot on the board: a rainbow laid diagonally across the maze
 * and sliding along it, so the shards shimmer as one sheet of foil rather than
 * two hundred blinking lights.
 */
export const foilHue = (x: number, y: number, t: number): number => 290 + x * 9 + y * 6 - t * 40
