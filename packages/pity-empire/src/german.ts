import { tongue } from '@kxb/tongue'
import { BOX } from './german/box'
import { HUD } from './german/hud'
import { REFUSALS } from './german/refusals'
import { TALK } from './german/talk'
import { WAR } from './german/war'

export const GERMAN = { ...BOX, ...HUD, ...WAR, ...REFUSALS, ...TALK } as const

export const t = tongue(GERMAN)
/** A sentence there is German for. */
export type Words = Parameters<typeof t>[0]
