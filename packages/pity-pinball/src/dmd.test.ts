import { describe, expect, test } from 'bun:test'
import { DMD, measure, write } from './dmd-font'
import { GLASS } from './german/glass'

describe('the display in German', () => {
  test('every line fits the glass', () => {
    expect(Object.values(GLASS).filter((line) => measure(line) > DMD.width)).toEqual([])
  })
  test('every letter has been drawn', () => {
    const blank = (letter: string) => {
      const dots = new Uint8Array(DMD.width * DMD.height)
      write(dots, letter, 0, 0)
      return !dots.some(Boolean)
    }
    expect([...new Set(Object.values(GLASS).join(''))].filter((letter) => letter !== ' ' && blank(letter))).toEqual([])
  })
})
