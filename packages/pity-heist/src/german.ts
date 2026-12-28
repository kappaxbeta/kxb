import { tongue } from '@kxb/tongue'
import { COVER } from './german/cover'
import { LOOT } from './german/loot'
import { NIGHT } from './german/night'

export const GERMAN = { ...COVER, ...NIGHT, ...LOOT } as const

export const t = tongue(GERMAN)

/** A name as it is, or what somebody is called who did not say one. */
export const called = (name: string): string => (name === 'SOMEONE' ? t(name) : name)
