import { tongue } from '@kxb/tongue'
import { CARDS } from './german/cards'
import { CRIMES } from './german/crimes'
import { OPENERS } from './german/openers'
import { PAGES } from './german/pages'
import { SENTENCES } from './german/sentences'

export const GERMAN = { ...PAGES, ...CARDS, ...CRIMES, ...OPENERS, ...SENTENCES } as const

export const t = tongue(GERMAN)

/** What somebody without a name is called travels in English, like a name. */
export const named = (name: string): string => (name === 'SOMEBODY' ? t('SOMEBODY') : name)
