import { tongue } from '@kxb/tongue'
import { COMPANY } from './german/company'
import { DUELS } from './german/duels'
import { GOODS } from './german/goods'
import { HOME } from './german/home'
import { KEYS } from './german/keys'
import { MAIL } from './german/mail'
import { MENU } from './german/menu'
import { SCREENS } from './german/screens'
import { TOASTS } from './german/toasts'

/** The village, a file for every corner of it. What the neighbours say is next to what they say in English: `german` in play/chats, play/letters and village. */
export const GERMAN = { ...SCREENS, ...KEYS, ...GOODS, ...HOME, ...MAIL, ...MENU, ...COMPANY, ...DUELS, ...TOASTS } as const
export const t = tongue(GERMAN)
