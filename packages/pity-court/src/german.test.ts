import { afterEach, describe, expect, test } from 'bun:test'
import { speak } from '@kxb/tongue'
import { CRIMES, FACES, NUDGES, OPENERS, PARDONS, SENTENCES } from './cases'
import { GERMAN, t } from './german'

afterEach(() => void speak('en'))
const german = GERMAN as Record<string, string>

describe('the books in German', () => {
  test('have everything that is in the English ones', () => {
    const cards = Object.values(FACES).flatMap(({ name, does, played }) => [name, does, played])
    const all = [...CRIMES.flatMap(({ crime, evidence }) => [crime, evidence]), ...cards, ...OPENERS, ...NUDGES, ...SENTENCES, ...PARDONS]
    expect(all.filter((one) => !Object.hasOwn(german, one))).toEqual([])
  })

  test('have charges that fit after "angeklagt, "', () => {
    for (const { crime, evidence } of CRIMES) {
      // The verb with "zu" is at the end, or only a clause comes after it.
      expect(german[crime]).toMatch(/ zu [a-zäöüß]+(,|$)/)
      expect(german[crime]).not.toMatch(/\.$/)
      expect(german[crime].length).toBeLessThan(100)
      expect(german[evidence]).toMatch(/[.“]$/)
      expect(german[evidence].length).toBeLessThan(75)
    }
  })

  test('have openers that somebody can go on from', () => {
    speak('de')
    for (const one of OPENERS) expect(t.any(one)).toMatch(/[^.!?…]$/)
  })
})
