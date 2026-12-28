import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, expect, test } from 'bun:test'
import { speak } from '@kxb/tongue'
import { GERMAN } from './german'
import { sayFor } from './play/talk'
import { begin, GUESTS, TOWERS, type Cue } from './sim'

afterEach(() => void speak('en'))

const missing = (said: readonly string[]) => said.filter((one) => !Object.hasOwn(GERMAN, one))

test('every tower, guest and computer has its German', () => {
  expect(missing([...Object.values(TOWERS), ...Object.values(GUESTS)].flatMap((one) => [one.name, one.does]))).toEqual([])
  expect(missing(begin({ seed: 1, level: 'mild', builder: null, sender: null }).chairs.map((one) => one.name))).toEqual([])
})

test('every refusal has its German', () => {
  const text = ['sim/commands.ts', 'net/session.ts'].map((file) => readFileSync(join(import.meta.dir, file), 'utf8')).join('\n')
  const said = [...text.matchAll(/'([A-Z][a-z]+(?: [a-zA-Z]+)+)'/g)].map((found) => found[1])
  expect(said.length).toBeGreaterThan(15)
  expect(missing(said)).toEqual([])
})

test('everything said during a night has its German', () => {
  const cues: Cue[] = [
    ...[0, 1, 2, 3, 4, 5].map((hour) => ({ type: 'hour', hour }) as Cue),
    ...([0, 1] as const).map((side) => ({ type: 'pity', side, amount: 14 }) as Cue),
  ]
  for (const cue of cues) {
    for (let turn = 0; turn < 6; turn += 1) {
      speak('en')
      const english = sayFor(cue, null, turn)!
      speak('de')
      const german = sayFor(cue, null, turn)!
      expect(german.text).not.toBe(english.text)
      if (english.small) expect(german.small).not.toBe(english.small)
    }
  }
})
