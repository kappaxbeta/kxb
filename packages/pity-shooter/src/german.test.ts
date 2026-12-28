import { afterEach, expect, test } from 'bun:test'
import { speak } from '@kxb/tongue'
import { SKILLS } from './bots'
import { BOT_NAMES } from './bots/names'
import { called, GERMAN } from './german'
import { ARSENAL, BOOSTER_NAMES } from './rules'
import { awardsFor } from './rules/awards'
import { giftFor } from './rules/pity'
import { newTally } from './rules/stats'
import { islandName, readName } from './world/name'
import { LANDS } from './world'

afterEach(() => void speak('en'))

const missing = (said: readonly string[]) => said.filter((one) => !Object.hasOwn(GERMAN, one))

test('every gun, booster, gift and bot has its German', () => {
  expect(missing(Object.values(ARSENAL).map((one) => one.name))).toEqual([])
  expect(missing(Object.values(BOOSTER_NAMES))).toEqual([])
  expect(missing([2, 3, 4, 5].map((pity) => giftFor(pity)!.words))).toEqual([])
  expect(missing(Object.values(SKILLS).map((one) => `${one.label} BOTS`))).toEqual([])
  expect(missing(BOT_NAMES.map((one) => `${one}|bot`))).toEqual([])
})

test('every prize has its German', () => {
  const best = { ...newTally(), bestStreak: 9, longest: 90, shots: 90, hits: 80, heads: 9, boosters: 9, mostPity: 9, taken: 900 }
  const awards = awardsFor(Array.from({ length: 7 }, (_, index) => ({ id: String(index), tally: best })))
  expect(awards.length).toBe(7)
  expect(missing(awards.map((one) => one.title))).toEqual([])
})

test('an island is the same island in both languages', () => {
  for (const land of LANDS) {
    for (let seed = 0; seed < 60; seed += 1) {
      const name = islandName(seed, land)
      expect(readName(name)).toBe(name)
      expect(missing(name.split(' '))).toEqual([])
      speak('de')
      expect(islandName(seed, land)).toBe(name)
      expect(readName(name)).toMatch(/E [A-ZÄÖÜ]+$/)
      speak('en')
    }
  }
})

test('a person keeps their name, and a bot apologises in the reader’s language', () => {
  expect([called('OOPS', true), called('OOPS')]).toEqual(['OOPS', 'OOPS'])
  speak('de')
  expect([called('OOPS', true), called('OOPS'), called('YOU')]).toEqual(['HOPPLA', 'OOPS', 'DU'])
})
