import { tongue } from '@kxb/tongue'
import { FACE_WORDS } from './german/faces'
import { RIVAL_WORDS } from './german/rivals'
import { RULE_WORDS } from './german/rules'
import { TABLE_WORDS } from './german/table'

/** One file a subject in ./german. */
export const GERMAN = { ...FACE_WORDS, ...RULE_WORDS, ...RIVAL_WORDS, ...TABLE_WORDS } as const

export const t = tongue(GERMAN)
