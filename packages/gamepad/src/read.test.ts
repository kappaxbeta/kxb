import { describe, expect, test } from 'bun:test'
import { hatOf, readPads, stickOf, type RawPad, type Seen } from './read'

const pad = (change: Partial<RawPad> & { down?: number[] } = {}): RawPad => ({
  id: 'Test pad', index: 0, mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
  buttons: Array.from({ length: 17 }, (_, at) => ({ pressed: change.down?.includes(at) ?? false, value: 0 })),
  ...change,
})
const joystick = (axes: number[], down: number[] = []) => pad({ id: 'Joystick (Vendor: 046d)', mapping: '' as GamepadMappingType, axes, down })
const seen = (): Seen => new Map()

describe('reading pads #reads', () => {
  test('nothing plugged in is nothing', () => {
    expect(readPads([null, null], seen())).toBeNull()
    expect(readPads([pad({ connected: false })], seen())).toBeNull()
  })
  test('a standard pad: both sticks and every button by name', () => {
    const state = readPads([pad({ axes: [1, 0, 0, -1], down: [0, 7, 14] })], seen())!
    expect(state.move).toEqual({ x: 1, y: 0 })
    expect(state.look.y).toBe(-1)
    expect([...state.down].sort()).toEqual(['a', 'left', 'rt'])
    expect(state.single).toBe(false)
  })
  test('a trigger pressed halfway counts, though the browser has not called it pressed', () => {
    const half = pad()
    const buttons = half.buttons.map((one, at) => (at === 6 ? { pressed: false, value: 0.5 } : one))
    expect(readPads([{ ...half, buttons }], seen())!.down.has('lt')).toBe(true)
  })
  test('a thumb resting on the stick is not a push, and a corner is no faster than straight on', () => {
    expect(stickOf(0.1, 0.1)).toEqual({ x: 0, y: 0 })
    const corner = stickOf(1, 1)
    expect(Math.hypot(corner.x, corner.y)).toBeCloseTo(1)
  })
  test('a joystick moves with its first two axes, and its resting throttle is not a push', () => {
    const known = seen()
    readPads([joystick([0, 0, -1])], known)
    const state = readPads([joystick([0, 1, -1])], known)!
    expect(state.move).toEqual({ x: 0, y: 1 })
    expect(state.look).toEqual({ x: 0, y: 0 })
    expect(state.single).toBe(true)
    expect(state.kind).toBe('joystick')
  })
  test('an axis that has never been in the middle is not believed', () => {
    const known = seen()
    expect(readPads([joystick([-1, -1])], known)!.move).toEqual({ x: 0, y: 0 })
    readPads([joystick([0, 0])], known)
    expect(readPads([joystick([-1, 0])], known)!.move.x).toBe(-1)
  })
  test('the hat on a joystick is the four arrows', () => {
    expect(hatOf(-1)).toEqual(['up'])
    expect(hatOf(-1 + 2 / 7)).toEqual(['up', 'right'])
    expect(hatOf(1)).toEqual(['up', 'left'])
    expect(hatOf(3.2857)).toEqual([])
    expect(hatOf(0)).toEqual([])
    expect(hatOf(undefined)).toEqual([])
  })
  test('two pads are one, and whoever is moving names the buttons', () => {
    const state = readPads([pad({ id: 'Xbox' }), pad({ id: 'DualSense', index: 1, down: [1] })], seen())!
    expect(state.kind).toBe('playstation')
    expect([...state.down]).toEqual(['b'])
  })
  test('a headset has hands of its own', () => {
    expect(readPads([pad({ mapping: 'xr-standard' as GamepadMappingType, down: [0] })], seen())).toBeNull()
  })
})
