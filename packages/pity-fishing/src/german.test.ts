import { afterEach, expect, test } from 'bun:test'
import { speak } from '@kxb/tongue'
import { WINDOWS } from './draw-ruins'
import { GERMAN } from './german'
import { sorryLine } from './pity'
import { KINDS, SPECIES } from './species'

afterEach(() => void speak('en'))

test('everything that swims or has sunk has its German', () => {
  const said = [...KINDS.flatMap(kind => [SPECIES[kind].name, SPECIES[kind].says]), ...WINDOWS.flatMap(box => [box.title, ...box.lines])]
  expect(said.filter(line => !Object.hasOwn(GERMAN, line))).toEqual([])
})

test('every step of pity has its German', () => {
  for (const pity of [1, 2, 3]) {
    speak('en')
    const english = sorryLine(pity)
    speak('de')
    expect(sorryLine(pity)).not.toBe(english)
  }
})
