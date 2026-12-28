import { afterEach, describe, expect, test } from 'bun:test'
import { numeral, speak, tongue } from './index'

const t = tongue({ 'Once more': 'Noch einmal', '{n} coins': '{n} Münzen', 'Draw|a tie': 'Unentschieden', 'Draw|a card': 'Ziehen' })

afterEach(() => void speak('en'))

describe('saying it', () => {
  test('English until somebody asks for German', () => {
    expect(t('Once more')).toBe('Once more')
    speak('de-AT')
    expect(t('Once more')).toBe('Noch einmal')
  })
  test('a language no game is written in is English', () => {
    speak('de')
    speak('bg')
    expect(t('Once more')).toBe('Once more')
  })
  test('slots are filled in both', () => {
    expect(t('{n} coins', { n: 3 })).toBe('3 coins')
    speak('de')
    expect(t('{n} coins', { n: 3 })).toBe('3 Münzen')
  })
  test('one English word can be two German ones', () => {
    expect(t('Draw|a tie')).toBe('Draw')
    speak('de')
    expect(t('Draw|a tie')).toBe('Unentschieden')
    expect(t('Draw|a card')).toBe('Ziehen')
  })
  test('what has no German stays readable', () => {
    speak('de')
    expect(t.any('Somebody new')).toBe('Somebody new')
    expect(t.any('constructor')).toBe('constructor')
  })
  test('numbers', () => {
    expect(numeral(12000)).toBe('12,000')
    speak('de')
    expect(numeral(12000)).toBe('12.000')
  })
})
