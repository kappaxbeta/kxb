import type { GameEvent } from './game'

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
      if (e.streak >= 3) return { big: e.streak === 3 ? 'Turkey!' : `${e.streak} in a row`, small: 'who are you', tone: 'gold' }
      if (e.streak === 2) return { big: 'Double!', tone: 'gold' }
      return { big: 'Strike!', tone: 'rainbow' }
    case 'spare':
      return { big: 'Spare', small: pick(['tidy', 'cleaned up', 'nice pickup']), tone: 'rainbow' }
    case 'gutter':
      return { big: 'Gutter', small: 'pity bumpers up for the next ball', tone: 'pity' }
    case 'zero':
      return { big: 'Nothing', small: pick(['not one', 'the pins felt that', 'a breeze, at most']), tone: 'pity' }
    case 'split':
      return { big: 'Split', small: e.split.join(' – '), tone: 'plain' }
    case 'nine':
      return { big: '9', small: pick(['so close', 'one left, of course', 'that one pin']), tone: 'plain' }
    default:
      return e.pins >= 7 ? { big: String(e.pins), tone: 'plain' } : null
  }
}

export function verdict(score: number): string {
  if (score >= 250) return 'Unreasonable.'
  if (score >= 200) return 'A real bowler.'
  if (score >= 150) return 'Respectable.'
  if (score >= 100) return 'Not bad at all.'
  if (score >= 60) return 'There were moments.'
  return 'A pity score. Again?'
}
