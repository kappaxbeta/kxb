import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { speak } from '@kxb/tongue'
import { FACES, type Amount } from './cards'
import { lines, WORDS } from './cards/describe'
import { GERMAN } from './german'
import { KIND_NAMES } from './play/card'
import { RIVALS } from './rivals'

/** What is looked up as data, which no type checks. */
const missing = (sentences: readonly string[]) => sentences.filter((sentence) => !Object.hasOwn(GERMAN, sentence))

describe('German', () => {
  test('for every card', () => {
    expect(missing(FACES.flatMap((face) => [face.name, face.quip]))).toEqual([])
    expect(missing(Object.values(KIND_NAMES))).toEqual([])
    expect(missing(['sorry', 'so-sorry', 'heartbroken'].map((kind) => `for a ${KIND_NAMES[kind as 'sorry']} card`))).toEqual([])
    expect(missing(WORDS.map(({ word }) => word))).toEqual([])
  })
  test('for everything the crowd throws', () => {
    const thrown = FACES.filter((face) => face.kind === 'crowd').map(({ name }) => `The crowd feels bad and throws ${name.charAt(0).toLowerCase()}${name.slice(1)}.`)
    expect(missing(thrown)).toEqual([])
  })
  test('for every rival', () => {
    expect(missing(RIVALS.flatMap(({ name, turns, talk }) => [name, ...turns.map((turn) => turn.name), talk.hello, talk.again, talk.low, talk.beaten, ...talk.sorry]))).toEqual([])
  })
  describe('and for what a card does', () => {
    beforeAll(() => void speak('de'))
    afterAll(() => void speak('en'))
    const now = { worth: (amount: Amount) => (typeof amount === 'number' ? amount : amount.base), hype: 0 }
    test.each(FACES.map((face) => [face.id, face] as const))('%s', (_, face) => {
      for (const line of [...lines(face), ...lines(face, now)]) expect(line).not.toMatch(/\b(Hit|Guard|Guilt|Static|Heal|Draw|Nerve|Lose|every|grows|times|twice)\b|[{}]/)
    })
  })
})
