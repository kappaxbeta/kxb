import type { GameEvent } from './game'
import { t } from './german'

/**
 * What the room says after each ball.
 *
 * Mostly kind, sometimes not. The gutter line is the one that matters: it is
 * the only message that tells you something has changed - the bumpers are up
 * for your next ball - so it says so in as many words.
 */
export interface Toast {
  big: string
  small?: string
  tone: 'gold' | 'rainbow' | 'pity' | 'plain'
}

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]

export function toastFor(e: Extract<GameEvent, { type: 'result' }>): Toast | null {
  switch (e.outcome) {
    case 'strike':
      if (e.streak >= 3) return { big: e.streak === 3 ? 'Turkey!' : t('{n} in a row', { n: e.streak }), small: t('who are you'), tone: 'gold' }
      if (e.streak === 2) return { big: 'Double!', tone: 'gold' }
      return { big: 'Strike!', tone: 'rainbow' }
    case 'spare':
      return { big: 'Spare', small: pick([t('tidy'), t('cleaned up'), t('nice pickup')]), tone: 'rainbow' }
    case 'gutter':
      return { big: t('Gutter'), small: t('pity bumpers up for the next ball'), tone: 'pity' }
    case 'zero':
      return { big: t('Nothing'), small: pick([t('not one'), t('the pins felt that'), t('a breeze, at most')]), tone: 'pity' }
    case 'split':
      return { big: 'Split', small: e.split.join(' – '), tone: 'plain' }
    case 'nine':
      return { big: '9', small: pick([t('so close'), t('one left, of course'), t('that one pin')]), tone: 'plain' }
    default:
      return e.pins >= 7 ? { big: String(e.pins), tone: 'plain' } : null
  }
}

export function verdict(score: number): string {
  if (score >= 250) return t('Unreasonable.')
  if (score >= 200) return t('A real bowler.')
  if (score >= 150) return t('Respectable.')
  if (score >= 100) return t('Not bad at all.')
  if (score >= 60) return t('There were moments.')
  return t('A pity score. Again?')
}
