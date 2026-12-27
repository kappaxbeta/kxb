import { describe, expect, it } from 'bun:test'
import { dice, STOCK, type Who } from '../../village'
import { onGift, PENS, write } from './index'
import { topicOf, wordOf } from './topic'

describe('what a letter is about', () => {
  it('is heard, more or less', () => {
    const said = {
      shout: 'WHERE IS MY COUCH', sorry: 'I am sorry about the fence', love: 'I miss you!', thanks: 'Thank you for the lamp', food: 'Do you like cake?', question: 'Where do you sleep?', joke: 'haha that was good',
      long: 'and then '.repeat(25), short: 'hi', plain: 'The sea is purple again today.',
    }
    for (const [topic, text] of Object.entries(said)) expect(topicOf(text), text).toBe(topic as never)
    // Neither numbers nor a script without capitals is shouting.
    expect(topicOf('1234567890 12345')).toBe('plain')
    expect(topicOf('こんにちは、げんきですか、またあした')).toBe('plain')
  })
  it('comes down to one word', () => {
    expect(wordOf('The sea is magnificent today')).toBe('magnificent')
    expect(wordOf('x '.repeat(9))).toBe('hello')
    expect(wordOf('a'.repeat(300)).length).toBeLessThan(19)
  })
})

it('writes a whole letter for everybody, with no gaps left in it', () => {
  for (const who of Object.keys(PENS) as Who[]) {
    for (const gift of STOCK) expect(onGift(who, gift)).not.toMatch(/[{}]/)
    for (const why of ['answer', 'thanks', 'hello', 'news'] as const) {
      const text = write({ who, why, text: 'The sea is magnificent today.', gift: why === 'news' || why === 'hello' ? undefined : 'thing:lamp', back: 'seed:rose', roll: dice(5) })
      expect(text).not.toMatch(/[{}]|undefined/)
      expect(text.length).toBeLessThan(900)
      if (why === 'answer') expect(text).toContain('magnificent')
    }
  }
})
