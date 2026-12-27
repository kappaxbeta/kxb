import type { Kind } from '../rules/pieces'

/**
 * What everything is made of, for the game and for its cover.
 *
 * The long one is the only piece with no colour. It is the one everybody is
 * waiting for, so it is the lit one - and on the cover it is the I.
 */

export interface Paint {
  face: string
  /** The lit top edge, and the shaded bottom one. */
  light: string
  dark: string
}

export const PAINT: Record<Kind, Paint> = {
  I: { face: '#fff1d0', light: '#ffffff', dark: '#d9b679' },
  O: { face: '#ffb52e', light: '#ffd679', dark: '#b87410' },
  T: { face: '#ff6b57', light: '#ff9f8f', dark: '#b03526' },
  S: { face: '#3fc98f', light: '#85e8be', dark: '#1c7f57' },
  Z: { face: '#ff8fbd', light: '#ffc0da', dark: '#b4517d' },
  J: { face: '#3f9df2', light: '#8cc8ff', dark: '#1a5d9e' },
  L: { face: '#a98bf5', light: '#d0bfff', dark: '#6547b3' },
}

export const PIT = { deep: '#071314', wall: '#10282a', line: '#1a3a3c', ink: '#071314' } as const
