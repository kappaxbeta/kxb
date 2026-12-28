import { afterEach, expect, test } from 'bun:test'
import { speak } from '@kxb/tongue'
import { sorryLine } from './pity'

afterEach(() => void speak('en'))

test('every step of pity has its German', () => {
  for (const pity of [1, 2, 3, 4]) {
    speak('en')
    const english = sorryLine(pity)
    speak('de')
    expect(sorryLine(pity)).not.toBe(english)
  }
})
