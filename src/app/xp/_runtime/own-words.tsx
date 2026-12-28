'use client'

import { createContext, useContext, useMemo } from 'react'
import type { XpDocument } from '@kxb/xp'
import { translator } from '@kxb/xp/words'
import { useLocale } from '@/app/i18n/locale-context'
import { t } from './german'

/**
 * What a level says, in the reader's language.
 *
 * A document writes English everywhere: the name of a key, a side, a counter,
 * the line under a phase. Those are also what its rules match on, so they stay
 * English until they are drawn, and whatever draws one asks here. The level's
 * own `words` block answers first, then the runtime for the lines it says
 * itself; a sentence nobody translated is drawn as it was written.
 */
export type OwnWords = (text: string) => string

export function ownWords(words: XpDocument['words'], locale: string): OwnWords {
  const level = translator(words, locale)
  return (text) => {
    const said = level(text)
    return said === text ? t.any(text) : said
  }
}

const Own = createContext<OwnWords>((text) => text)

export function LevelWords({ words, children }: { words: XpDocument['words']; children: React.ReactNode }) {
  const locale = useLocale()
  const own = useMemo(() => ownWords(words, locale), [words, locale])
  return <Own.Provider value={own}>{children}</Own.Provider>
}

export const useOwnWords = (): OwnWords => useContext(Own)
