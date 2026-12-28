import { afterEach, expect, test } from 'bun:test'
import { speak } from '@kxb/tongue'
import { formatXoin } from '../market/units'
import { decimal, typed } from './decimal'

afterEach(() => void speak('en'))

test('a holding put into the field is read back as the same amount', () => {
  for (const [locale, shown] of [['en', '1.234'], ['de', '1,234']] as const) {
    speak(locale)
    expect(decimal(formatXoin(1234))).toBe(shown)
    expect(typed(shown)).toBe(1.234)
  }
})
test('English leaves what is typed alone', () => {
  expect(typed('1,5')).toBeNaN()
})
