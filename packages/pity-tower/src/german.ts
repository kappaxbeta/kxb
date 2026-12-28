import { tongue } from '@kxb/tongue'
import { COVER } from './german/cover'
import { NIGHT } from './german/night'
import { RULES } from './german/rules'

export const GERMAN = { ...COVER, ...NIGHT, ...RULES } as const

export const t = tongue(GERMAN)
