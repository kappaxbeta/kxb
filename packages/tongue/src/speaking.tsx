'use client'

import { Fragment, type ReactNode } from 'react'
import { speak } from './spoken'

/**
 * Everything in here speaks this language.
 *
 * Keyed by it, so that a change of language starts the game's screens again:
 * nothing inside knows to ask a second time.
 */
export function Speaking({ locale, children }: { locale: string; children: ReactNode }) {
  return <Fragment key={speak(locale)}>{children}</Fragment>
}
