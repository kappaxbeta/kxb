/**
 * The colours, shared by the canvas and the cover's CSS.
 *
 * Hyperwave is a short list - a hot pink, a cyan, a violet, a sunset's
 * yellow and orange, and a near-black indigo to put them on - and the
 * holographic part is not a colour at all but a hue that keeps moving: see
 * `holoHue`, which is what makes the formation shimmer like foil as it
 * marches and as you tilt toward it.
 */

export const INK = {
  pink: '#ff3fd2',
  cyan: '#36e6ff',
  violet: '#8a4dff',
  sun: '#ffe066',
  orange: '#ff8a3d',
  deep: '#12052e',
  night: '#05011a',
  ice: '#d7fbff',
} as const

/** The sky, top to horizon, then the floor under it. */
export const SKY = ['#05011a', '#140539', '#3b0b63', '#7a1373'] as const
export const FLOOR = '#0a0220'

/** The sun's face, top to bottom. */
export const SUN = ['#fff3a0', '#ffd25a', '#ff8a3d', '#ff3f8e', '#c21f9e'] as const

/** How many hues each sprite is pre-baked in (./sprite-bank). */
export const HUE_STEPS = 18

/**
 * Where on the colour wheel something at (x, y) is right now: a diagonal
 * band of rainbow sliding across the field with time and with the pointer.
 */
export function holoHue(x: number, y: number, clock: number, tilt: number): number {
  const h = x * 1.3 + y * 1.9 + clock * 55 + tilt * 70
  return ((h % 360) + 360) % 360
}
