import { spoken } from '@kxb/tongue'
import { GERMAN_ABOUT } from './german/topic'
import type { Topic } from './pen'

const ABOUT: [Topic, RegExp][] = [
  ['sorry', /\b(sorry|apolog\w*|my fault)\b/i],
  ['love', /\b(love|miss you|hugs?|friends?|heart)\b|[♥❤]|<3/i],
  ['thanks', /\b(thanks?|thank you|cheers)\b/i],
  ['joke', /\b(haha\w*|lol|joke|funny|knock knock)\b/i],
  ['food', /\b(fruit|soup|cake|peach\w*|lemon\w*|pizza|hungry|eat|dinner|lunch|melon\w*|coconut\w*)\b/i],
]

/** Reads a letter the way a neighbour does: quickly, and with great confidence. */
export function topicOf(text: string): Topic {
  const letters = text.replace(/[^\p{L}]/gu, '')
  if (letters.length >= 8 && letters === letters.toUpperCase() && letters !== letters.toLowerCase()) return 'shout'
  for (const [topic, words] of spoken() === 'de' ? [...GERMAN_ABOUT, ...ABOUT] : ABOUT) if (words.test(text)) return topic
  if (text.includes('?')) return 'question'
  if (text.length > 180) return 'long'
  return text.length < 14 ? 'short' : 'plain'
}
/** The word they will not stop thinking about. */
export function wordOf(text: string): string {
  const words = text.match(/\p{L}{4,18}/gu) ?? []
  return words.reduce((best, word) => (word.length > best.length ? word : best), '') || (spoken() === 'de' ? 'hallo' : 'hello')
}
