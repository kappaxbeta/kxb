'use client'

import type { FrameProps } from '@kxb/xp'
import { PityGame } from '@kxb/pity/play'
import { tongueFor } from '@kxb/pity/words'
import { useLocale } from '@/app/i18n/locale-context'

/**
 * `@kxb/pity`, wearing the platform's frame contract.
 *
 * Most of that contract is about other people - a topic, a lobby, a match's
 * clock - and this is a game for one, so it takes the host for somewhere to keep
 * a best score, and the reader's language. See `./maumau.tsx` for why the
 * language is read here.
 */
export function PityFrame({ host, transparent }: FrameProps) {
  return <PityGame host={host} transparent={transparent} tongue={tongueFor(useLocale())} />
}
