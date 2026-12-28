import { afterEach, expect, test } from 'bun:test'
import { speak } from '@kxb/tongue'
import { called, GERMAN } from './german'
import { clock, nth } from './play/view'
import { ITEMS, PACE } from './race'
import { growCourse, readName } from './track'

afterEach(() => void speak('en'))

test('every item and pace has its German', () => {
  const said = [...Object.values(ITEMS), ...Object.values(PACE)].map((one) => one.label)
  expect(said.filter((one) => !Object.hasOwn(GERMAN, one))).toEqual([])
})

test('a course is the same course in both languages', () => {
  for (let seed = 0; seed < 40; seed += 1) {
    const { name } = growCourse(seed)
    expect(readName(name)).toBe(name)
    expect(name.split(' ').filter((half) => !Object.hasOwn(GERMAN, half))).toEqual([])
    speak('de')
    expect(growCourse(seed).name).toBe(name)
    expect(readName(name)).toMatch(/^[A-ZÄÖÜ]+-[A-ZÄÖÜ]+$/)
    speak('en')
  }
})

test('times, places and names', () => {
  expect([clock(83.417), nth(2), called('YOU')]).toEqual(['1:23.42', 'ND', 'YOU'])
  speak('de')
  expect([clock(83.417), nth(2), called('YOU'), called('START')]).toEqual(['1:23,42', '.', 'DU', 'START'])
})
