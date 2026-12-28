import type { Game } from './game'
import { t } from './german'

/**
 * What to do with the one button right now, in as few words as fit.
 *
 * The first fish are talked through from cast to bucket. After that only the
 * two things that cost you something are worth interrupting for: a fish about
 * to run, and a line gone slack.
 */
export interface Prompt {
  text: string
  /** Hold it, let it go, or neither in particular. */
  hand: 'hold' | 'free' | null
}

/** Fish landed before it stops explaining. */
const LEARNED = 3

export function promptFor(g: Game): Prompt | null {
  if (g.phase === 'fighting' && g.fight) {
    const { mood, tension } = g.fight
    if (mood !== 'calm') return { text: t('LET GO'), hand: 'free' }
    if (tension < 0.16) return { text: t('PULL'), hand: 'hold' }
  }
  const caught = Object.values(g.bucket).reduce((sum, n) => sum + n, 0)
  if (caught >= LEARNED) return null
  switch (g.phase) {
    case 'ready':
      return { text: t('HOLD TO CAST'), hand: 'hold' }
    case 'winding':
      return { text: t('LET GO TO THROW'), hand: 'free' }
    case 'sinking':
      return { text: t('LET GO TO SINK, HOLD TO REEL'), hand: null }
    case 'fighting':
      return { text: t('HOLD TO PULL IT IN'), hand: 'hold' }
    default:
      return null
  }
}
