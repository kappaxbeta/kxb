import { afterEach, describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { speak } from '@kxb/tongue'
import { GERMAN } from './german'
import { called } from './play/called'
import { noted, titled } from './play/shelf'
import { BUILDINGS, GOODS, HOME_NAMES, SHIPS, TAXES, TRAITS, TROOPS } from './sim'

const missing = (sentences: readonly string[]): string[] => sentences.filter((one) => !Object.hasOwn(GERMAN, one))

afterEach(() => void speak('en'))

/** The war is played in English on every machine, so its sentences only meet their German when they are drawn. */
describe('everything the war says has German', () => {
  test('what is in the catalogues', () => {
    const things = [...Object.values(BUILDINGS), ...Object.values(TROOPS), ...Object.values(SHIPS), ...Object.values(TRAITS)]
    expect(missing(things.flatMap((one) => [one.name, one.does]))).toEqual([])
    expect(missing([...HOME_NAMES.filter(Boolean), ...GOODS, ...TAXES.flatMap((tax) => [tax.name, `${tax.name} tax`])])).toEqual([])
  })

  test('why a city feels the way it does', () => {
    const said = readFileSync(join(import.meta.dir, 'sim/economy.ts'), 'utf8').matchAll(/why: '([^']+)'/g)
    expect(missing([...said].map((found) => found[1]))).toEqual([])
  })

  test('every refusal, with its numbers in it', () => {
    const dir = join(import.meta.dir, 'sim')
    const source = readdirSync(dir).filter((name) => !name.includes('.test.') && name !== 'begin.ts').map((name) => readFileSync(join(dir, name), 'utf8')).join('\n')
    const plain = [...source.matchAll(/'([A-Z][^'\n]+\.)'/g)].map((found) => found[1])
    expect(plain.length).toBeGreaterThan(30)
    expect(missing(plain)).toEqual([])
    const filled = [...source.matchAll(/`([^`\n]*\$\{[^`\n]*\.)`/g)].map((found) => found[1])
    const kinds: [RegExp, readonly string[]][] = [
      [/^Not enough /, GOODS.map((good) => `Not enough ${good}.`)],
      [/^Needs a level .* citadel\.$/, ['Needs a level 2 citadel.', 'Needs a level 3 citadel.']],
      [/^Needs .* people on this planet\.$/, ['Needs 22 people on this planet.', 'Needs 55 people on this planet.']],
      [/needs a level .* citadel\.$/, Object.values(BUILDINGS).filter((one) => 'keep' in one && one.keep > 1).map((one) => `${one.name} needs a level 2 citadel.`)],
      [/has to stand on its own field\.$/, (['quarry', 'mine', 'goldmine'] as const).map((kind) => `${BUILDINGS[kind].name} has to stand on its own field.`)],
    ]
    for (const one of filled) expect([one, kinds.some(([shape]) => shape.test(one))]).toEqual([one, true])
    expect(missing(kinds.flatMap(([, all]) => all))).toEqual([])
  })
})

describe('a save', () => {
  test('is written in English and read in German', () => {
    speak('de')
    expect(titled('Marzipan · 1 player')).toBe('Marzipan · 1 Spieler')
    expect(titled('Marzipan · against (2)')).toBe('Marzipan · gegeneinander (2)')
    expect(noted('12 min · 1 planet · 40 people')).toBe('12 min · 1 Planet · 40 Leute')
  })
  test('keeps the name somebody gave it', () => {
    speak('de')
    expect(titled('together at last')).toBe('together at last')
  })
  test('is left alone in English', () => {
    expect([titled('Marzipan · 1 player'), noted('12 min · 3 planets · 40 people')]).toEqual(['Marzipan · 1 player', '12 min · 3 planets · 40 people'])
  })
})

test('only the names the game made up are German', () => {
  speak('de')
  expect(['You', 'Player 2', 'Gold'].map(called)).toEqual(['Du', 'Spieler 2', 'Gold'])
})
