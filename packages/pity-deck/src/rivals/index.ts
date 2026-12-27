import { MALL } from './mall'
import { PLAZA } from './plaza'
import type { Rival } from './rival'
import { SUMMIT } from './summit'

export * from './rival'

/** The nine, in the order you meet them. */
export const RIVALS: readonly Rival[] = [...MALL, ...PLAZA, ...SUMMIT]

export const ACTS = [
  { name: 'THE MALL', sub: 'Closed since 1996. Still open.' },
  { name: 'OCEAN PLAZA', sub: 'Your call is important to us.' },
  { name: 'THE LONG SUNSET', sub: 'It has been going down for years.' },
] as const
