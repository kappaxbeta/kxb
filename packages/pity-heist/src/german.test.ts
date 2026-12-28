import { afterEach, expect, test } from 'bun:test'
import { speak } from '@kxb/tongue'
import { GERMAN } from './german'
import { growNight, LOOT } from './night'
import { bye, headline, hmm, JOB_LINES, JOB_NAMES, sorry } from './play/lines'
import { newHeist, type Cue } from './rules'

afterEach(() => void speak('en'))

const missing = (said: readonly string[]) => said.filter((one) => !Object.hasOwn(GERMAN, one))

test('every job and everything said about a piece of loot has its German', () => {
  expect(missing([...Object.values(JOB_NAMES), ...Object.values(JOB_LINES)])).toEqual([])
  for (const { name } of Object.values(LOOT)) {
    const first = name.replace(/^./, (letter) => letter.toUpperCase())
    expect(missing([name, `You picked up ${name}.`, `{name} picked up ${name}.`, `${first} is in the van.`, `You have ${name}. Take it to the green mat.`])).toEqual([])
  }
})

test('the guards and the news speak German, about you and about others', () => {
  const heist = newHeist(3)
  const night = growNight(3)
  const cues = [
    ...night.loot.flatMap((_, bag) => [{ type: 'lifted', who: 'me', bag }, { type: 'lifted', who: 'you', bag }, { type: 'banked', who: 'me', bag }]),
    ...['me', 'you'].flatMap((who) => [{ type: 'caught', who, guard: 0 }, { type: 'freed', who, guard: 0 }]),
  ] as Cue[]
  const all = () => [...cues.map((cue) => headline(cue, heist, night, 'me')), ...Array.from({ length: 12 }, (_, by) => [sorry(heist, by), bye(heist, by)]).flat()]
  const english = all()
  speak('de')
  const german = all()
  expect(german.filter((one, index) => !one || one === english[index])).toEqual([])
  expect(hmm(heist)).toBe('Hallo?')
})
