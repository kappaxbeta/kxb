import type { Good, Trait } from '../sim'

/** The colours of the whole thing, in one place, so that pink is always the same pink. */
export const INK = '#07031f'
export const PINK = '#ff2fa0'
export const CYAN = '#27e8ff'
export const VIOLET = '#8b5cff'
export const GOLD = '#ffd23d'
export const ORANGE = '#ff8a3d'
export const MINT = '#4dffb0'
export const PALE = '#dfe6ff'

/** By empire: first chair, second chair, and the lords after them. Nobody's is grey. */
export const FLAGS = ['#27e8ff', '#ff3da6', '#ffc53d', '#9d6bff'] as const
export const flagOf = (empire: number): string => FLAGS[empire] ?? '#aab0cc'

export const GOOD_COLOURS: Record<Good, string> = {
  gold: '#ffd23d',
  wood: '#ff9a5c',
  stone: '#c9d2ff',
  metal: '#5cf0e0',
  grain: '#ffe58a',
  flour: '#fff4e0',
  meals: '#ff7ab8',
  beer: '#ffb52e',
}

/** What the ground, the haze and the sun look like on each sort of planet. */
export type Mood = { ground: string; line: string; haze: string; top: string; sun: string; low: string }
export const MOODS: Record<Trait, Mood> = {
  grove: { ground: '#170a3c', line: '#c22bff', haze: '#4a1270', top: '#080320', sun: '#ffd84a', low: '#ff2e88' },
  quarry: { ground: '#131640', line: '#6f8dff', haze: '#24306e', top: '#040620', sun: '#e8f0ff', low: '#7a6bff' },
  forge: { ground: '#1f0a24', line: '#ff5a3d', haze: '#5c1534', top: '#100214', sun: '#ffb03d', low: '#ff2f4f' },
  vault: { ground: '#1d1030', line: '#ffb52e', haze: '#5a2450', top: '#0d0418', sun: '#fff0a0', low: '#ff8a3d' },
  eden: { ground: '#2a0a3a', line: '#ff5fc8', haze: '#7a1f70', top: '#150326', sun: '#ffd0ee', low: '#ff3da6' },
  dust: { ground: '#1a1030', line: '#27e8ff', haze: '#2b2a68', top: '#060420', sun: '#ffd23d', low: '#ff6a4d' },
}
