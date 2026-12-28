import { expect, test } from 'bun:test'
import { REGIONS } from './course/region'
import { DRAGONS } from './dragons'
import { GERMAN } from './german'
import { TITLES } from './play/end-card'

/** What is looked up as data, which no type checks. */
test('regions, colours and verdicts have German', () => {
  const sentences = [...REGIONS.map(({ name }) => name), ...DRAGONS.map(({ id }) => id), ...TITLES.map(([, line]) => line)]
  expect(sentences.filter((sentence) => !Object.hasOwn(GERMAN, sentence))).toEqual([])
})
