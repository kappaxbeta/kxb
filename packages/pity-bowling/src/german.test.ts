import { afterEach, expect, test } from 'bun:test'
import { speak } from '@kxb/tongue'
import { newGame, scoreBall } from './game'

afterEach(() => void speak('en'))

test('every consolation has its German', () => {
  const said = (pityTaken: number) => scoreBall({ ...newGame(), pityTaken }, 0, 10).message!.text
  for (let at = 0; at < 7; at += 1) {
    speak('en')
    const english = said(at)
    speak('de')
    expect(said(at)).not.toBe(english)
  }
})
