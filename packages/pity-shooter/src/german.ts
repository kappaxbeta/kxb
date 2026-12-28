import { tongue } from '@kxb/tongue'
import { COVER } from './german/cover'
import { FIGHT } from './german/fight'
import { ISLANDS } from './german/islands'

export const GERMAN = { ...COVER, ...FIGHT, ...ISLANDS } as const

export const t = tongue(GERMAN)

/** A person's name as it is, a bot's in the reader's language, and what somebody is called who did not say one. */
export function called(name: string, bot = false): string {
  if (bot) return t.any(`${name}|bot`)
  return name === 'YOU' || name === 'SOMEONE' ? t(name) : name
}
