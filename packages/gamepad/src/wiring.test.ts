import { afterEach, describe, expect, test } from 'bun:test'
import { nameOf } from './names'
import { readPads, type RawPad } from './read'
import { readWiring, setWirings, type Wiring } from './wiring'

const cabinet: Wiring = { name: 'Cabinet', match: 'Zero Delay', buttons: { a: 7, start: 9 }, stick: { x: 3, y: 2, flipX: false, flipY: true } }
const any: Wiring = { ...cabinet, name: 'Any', match: '', buttons: { a: 5 } }
const pad = (id: string, pressed: number[], axes = [0, 0, 0, 0], mapping = ''): RawPad => ({
  id, index: 0, mapping: mapping as GamepadMappingType, connected: true, axes,
  buttons: Array.from({ length: 12 }, (_, at) => ({ pressed: pressed.includes(at), value: 0 })),
})
const down = (one: RawPad) => [...readPads([one], new Map())!.down]
afterEach(() => {
  setWirings([])
  readPads([pad('', [])], new Map())
})

describe('a joystick somebody has written down', () => {
  test('has the buttons that were written and no others', () => {
    setWirings([cabinet])
    expect(down(pad('ZERO DELAY encoder', [7, 0]))).toEqual(['a'])
  })
  test('has its stick where it was written, the right way up', () => {
    setWirings([cabinet])
    const seen = new Map()
    readPads([pad('Zero Delay', [])], seen)
    expect(readPads([pad('Zero Delay', [], [0, 0, 1, 0])], seen)!.move).toEqual({ x: 0, y: -1 })
  })
  test('is called by its own numbers, counted from one', () => {
    setWirings([cabinet])
    down(pad('Zero Delay', []))
    expect([nameOf('a', 'joystick'), nameOf('up', 'joystick')]).toEqual(['8', '▲'])
  })
})

describe('one nobody has', () => {
  test('is read as the browser numbers it', () => {
    setWirings([cabinet])
    expect(down(pad('Something else', [0]))).toEqual(['a'])
  })
  test('takes the general one, but a pad the browser knows does not', () => {
    setWirings([cabinet, any])
    expect(down(pad('Something else', [5]))).toEqual(['a'])
    expect(down(pad('Xbox', [1], [0, 0, 0, 0], 'standard'))).toEqual(['b'])
  })
})

test('nonsense is no wiring, and one odd button does not cost the rest', () => {
  for (const raw of [null, {}, { ...cabinet, name: ' ' }, { ...cabinet, stick: { x: 1, y: 1 } }]) expect(readWiring(raw)).toBeNull()
  expect(readWiring({ ...cabinet, buttons: { a: 7, b: -1, nose: 2 } })?.buttons).toEqual({ a: 7 })
})
