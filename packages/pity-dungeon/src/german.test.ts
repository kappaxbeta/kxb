import { expect, test } from 'bun:test'
import { GERMAN } from './german'
import { company, howItEnded, sorry } from './play/lines'
import { BEASTS, HABIT_FACTS, type BeastKind } from './rules'

/** What is looked up as data, which no type checks. Asked in English, a line answers with its own key. */
test('everybody down there speaks German', () => {
  const kinds = [...(Object.keys(BEASTS) as BeastKind[]), 'self'] as const
  const sentences = [
    ...[...Object.values(BEASTS), ...Object.values(HABIT_FACTS)].flatMap(({ name, does }) => [name, does]),
    ...kinds.flatMap((by) => [howItEnded(by), sorry(by)]),
    ...Array.from({ length: 10 }, (_, count) => company(count)),
    ...['hug!', 'that one!', 'coming through', 'AAAAA', 'ow', 'um, no', 'zzz'],
  ]
  expect(sentences.filter((sentence) => !Object.hasOwn(GERMAN, sentence))).toEqual([])
})
