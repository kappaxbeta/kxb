import { tongue } from '@kxb/tongue'
import { SCREEN_WORDS } from './german/screens'
import { THING_WORDS } from './german/things'
import { WHO_WORDS } from './german/who'

/** One file a subject in ./german. */
export const GERMAN = { ...SCREEN_WORDS, ...WHO_WORDS, ...THING_WORDS } as const

export const t = tongue(GERMAN)
