import { describe, expect, test } from 'bun:test'
import { editing, setPadPlace } from './edit'
import { parseXp } from './format'
import { readPad } from './pad'

const read = (raw: unknown) => {
  const problems: { at: string; message: string }[] = []
  return { pad: readPad(raw, 'pad', problems), problems }
}

describe('the pad block', () => {
  test('names only what differs', () => {
    expect(read({ open: 'y', Space: 'rb' })).toEqual({ pad: { open: 'y', Space: 'rb' }, problems: [] })
  })
  test('absent and empty both say nothing', () => {
    expect(read(undefined)).toEqual({ pad: undefined, problems: [] })
    expect(read({})).toEqual({ pad: undefined, problems: [] })
  })
  test('refuses what is not a place, a place given twice, and the button that opens the list', () => {
    expect(read({ open: 'banana' }).problems[0].at).toBe('pad.open')
    expect(read({ open: 'x', dash: 'x' }).problems[0].message).toContain('already "open"')
    expect(read({ open: 'back' }).problems).toHaveLength(1)
    expect(read(['a']).problems).toHaveLength(1)
  })
  test('goes through the parser on a cartridge, and is not there when nobody wrote it', () => {
    const cartridge = { format: 'xp/1', id: 'one', name: 'One', frame: { game: 'one' } }
    const parsed = parseXp({ ...cartridge, pad: { Space: 'x' } })
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.problems))
    expect(parsed.document.pad).toEqual({ Space: 'x' })
    const plain = parseXp(cartridge)
    expect(plain.ok && 'pad' in plain.document).toBe(false)
  })
})

describe('an author moving a button', () => {
  const parsed = parseXp({ format: 'xp/1', id: 'one', name: 'One', frame: { game: 'one' } })
  if (!parsed.ok) throw new Error('fixture')
  const start = editing(parsed.document)
  test('takes it from whoever had it, and the last one back leaves no block', () => {
    const one = setPadPlace(start, 'open', 'y')!
    const two = setPadPlace(one, 'dash', 'y')!
    expect(two.document.pad).toEqual({ dash: 'y' })
    expect(setPadPlace(two, 'dash', 'y')).toBeNull()
    expect('pad' in setPadPlace(two, 'dash', null)!.document).toBe(false)
  })
})
