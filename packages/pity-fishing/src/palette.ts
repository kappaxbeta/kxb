import type { Kind } from './species'

/**
 * The colours, shared by the canvas and the cover's CSS.
 *
 * Vaporwave is five pastels turned up until they hum, on an indigo that is
 * nearly black. Every kind of fish owns one, so in the dark a shape is
 * readable by colour before it is by outline - and the deeper it lives, the
 * further its colour is from the pink water at the top.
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

export const KIND_INK: Record<Kind, string> = {
  tetra: INK.aqua,
  angel: INK.pink,
  koi: INK.peach,
  puffer: INK.sun,
  ray: INK.lilac,
  lantern: INK.mint,
  sword: INK.hot,
  tape: INK.ice,
  bust: '#d9c7ff',
}

/** The sky, top to horizon. */
export const SKY = ['#0d0528', '#2b0f63', '#6d1f95', '#d8409f', '#ff8f8a'] as const

/** The sun's face, top to bottom. */
export const SUN = ['#fff29a', '#ffc27a', '#ff7f8a', '#ff48a8', '#b83ddb'] as const

/** The sea, waterline to floor, as part of the depth and a colour. */
export const WATER = [
  [0, '#c43c9c'],
  [0.025, '#83289c'],
  [0.1, '#411c8c'],
  [0.32, '#1d1468'],
  [0.65, '#0d0b45'],
  [1, '#070326'],
] as const

/** How tight the line is, as a colour: fine, careful, about to go. */
export const strain = (tension: number) => (tension < 0.62 ? INK.mint : tension < 0.82 ? INK.sun : INK.hot)
