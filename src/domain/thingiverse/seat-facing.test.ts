import { describe, expect, test } from 'bun:test'
import { freshPart, freshUse } from '@/domain/thingiverse/blueprint'
import { seatFacing, seatHeading } from '@/domain/thingiverse/seat-facing'

/**
 * The prod case this was written for: kxb's lobby "chilllounge", a standing
 * lamp at the origin with a couch either side of it - one facing +z, the other
 * turned round to face it. Copied from the row, seats and all.
 */
const chilllounge = {
  parts: [
    { ...freshPart('xp:furniture/couch_pillows'), at: { x: 1.5, y: 0, z: -2.5 }, turn: 0 },
    { ...freshPart('xp:furniture/couch_pillows'), at: { x: 1.5, y: 0, z: 2.5 }, turn: 2 },
  ],
  use: {
    ...freshUse(),
    seats: [
      { x: 0.7, y: 0.1, z: -2.2 },
      { x: 0.8, y: 0.1, z: 2 },
      { x: 2.1, y: 0, z: -2.3 },
      { x: 2.2, y: 0, z: 2 },
    ],
  },
}

describe('which way a seat faces', () => {
  test('each seat faces the way its own couch does', () => {
    expect(chilllounge.use.seats.map((seat) => seatFacing(chilllounge, seat))).toEqual([0, 2, 0, 2])
  })

  test('so the two couches face each other across the lamp', () => {
    const [a, b] = chilllounge.use.seats
    expect(seatHeading({ facing: 0 }, chilllounge, a)).toEqual({ x: 0, z: 1 })
    expect(seatHeading({ facing: 0 }, chilllounge, b)).toEqual({ x: 0, z: -1 })
  })

  test('and turn with the thing', () => {
    const [a] = chilllounge.use.seats
    // A quarter turn the way a model is drawn turned: front +z goes to +x.
    expect(seatHeading({ facing: 1 }, chilllounge, a)).toEqual({ x: 1, z: 0 })
    expect(seatHeading({ facing: 3 }, chilllounge, a)).toEqual({ x: -1, z: 0 })
  })

  test('a one-model thing faces its own way', () => {
    expect(seatFacing({}, { x: 0.4, z: -0.3 })).toBe(0)
  })

  test('a socket says which way, over whatever is nearest', () => {
    const stool = {
      parts: [
        {
          ...freshPart('xp:furniture/couch_pillows'),
          at: { x: 0, y: 0, z: 2 },
          turn: 2,
          sockets: [{ name: 'perch', at: { x: 0, y: 0.5, z: 0 }, turn: 1 }],
        },
      ],
    }
    expect(seatFacing(stool, { x: 0, z: 0, socket: 'perch' })).toBe(3)
    // A socket that is not there falls back to the nearest piece.
    expect(seatFacing(stool, { x: 0, z: 1.8, socket: 'gone' })).toBe(2)
  })
})
