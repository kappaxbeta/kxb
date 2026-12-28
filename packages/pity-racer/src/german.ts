import { tongue } from '@kxb/tongue'
import { COURSES } from './german/courses'
import { COVER } from './german/cover'
import { RACE } from './german/race'

export const GERMAN = { ...COVER, ...RACE, ...COURSES } as const

export const t = tongue(GERMAN)

/** A name as it is, or what somebody is called who did not say one. */
export const called = (name: string): string => (name === 'YOU' || name === 'SOMEONE' ? t(name) : name)
