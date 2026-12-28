import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'bun:test'
import { parseXp } from '@kxb/xp'
import { saidOf } from './said'

const XPS = 'public/xp/xps'
const levels = readdirSync(XPS)
  .filter((file) => file.endsWith('.xp.json'))
  .map((file) => {
    const parsed = parseXp(JSON.parse(readFileSync(`${XPS}/${file}`, 'utf8')))
    if (!parsed.ok) throw new Error(`${file} does not parse`)
    return { file, document: parsed.document }
  })

describe('the levels we ship, in German', () => {
  test.each(levels)('$file has a German blurb', ({ document }) => {
    const { blurb } = saidOf(document, 'de')
    expect(blurb).not.toBe(saidOf(document).blurb)
  })

  test.each(levels)('$file says its keys in German', ({ document }) => {
    const german = document.words?.de ?? {}
    const missing = (document.player?.keys ?? []).map((key) => key.does).filter((does) => !german[does])
    expect(missing).toEqual([])
  })
})

test('no locale is the words as written, and so is a language a level has none of', () => {
  const words = { de: { 'First room': 'Erster Raum' } }
  expect(saidOf({ name: 'First room', words }).name).toBe('First room')
  expect(saidOf({ name: 'First room', words }, 'bg').name).toBe('First room')
  expect(saidOf({ name: 'First room', words }, 'de-AT').name).toBe('Erster Raum')
})
