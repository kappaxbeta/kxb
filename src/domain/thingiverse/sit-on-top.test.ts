import { describe, expect, test } from 'bun:test'
import { asBodyClip } from '@/domain/lounge/body-clips'
import { freshUse, MAX_SEAT_OFFSET, seatClip } from '@/domain/thingiverse/blueprint'
import { sitOnTop } from '@/domain/thingiverse/sit-on-top'

/** A couch: a cushion 0.4 high across the front, a backrest 0.9 high behind. */
const couch = (_x: number, z: number) => (z > 0.2 ? 0.9 : 0.4)

describe('sitting on top', () => {
  test('every seat lands on whatever is under it, not on the bounding box', () => {
    const use = {
      ...freshUse(),
      seats: [
        { x: -0.4, y: 0, z: 0 },
        { x: 0.4, y: 0, z: 0 },
      ],
    }
    const sat = sitOnTop({ use }, couch)
    expect(sat.seats.map((seat) => seat.y)).toEqual([0.4, 0.4])
  })

  test('the three moments become the built-in floor sit, and the room can play them', () => {
    const sat = sitOnTop({ use: null }, couch)
    expect([sat.enter, sat.loop, sat.leave]).toEqual(['sit-down', 'sit', 'sit-up'])
    expect([asBodyClip(sat.enter), asBodyClip(sat.loop), asBodyClip(sat.leave)]).toEqual([
      'sit-down',
      'sit',
      'sit-up',
    ])
  })

  test('no use block yet is one seat at the origin, put on top', () => {
    const sat = sitOnTop({ use: null }, couch)
    expect(sat.seats).toEqual([{ x: 0, y: 0.4, z: 0 }])
  })

  test('a seat with its own clip keeps it', () => {
    const use = { ...freshUse(), seats: [{ x: 0, y: 0, z: 0, clip: 'drive' }] }
    expect(seatClip(sitOnTop({ use }, couch), 0)).toBe('drive')
  })

  test('a seat over nothing keeps the height somebody gave it', () => {
    const use = { ...freshUse(), seats: [{ x: 5, y: 0.25, z: 0 }] }
    expect(sitOnTop({ use }, () => null).seats[0].y).toBe(0.25)
  })

  test('a seat on a socket stays on the socket, with the nudge making up the rest', () => {
    const spec = {
      use: { ...freshUse(), seats: [{ x: 0, y: 0, z: 0, socket: 'cushion' }] },
      sockets: [{ name: 'cushion', at: { x: 0, y: 0.1, z: 0 }, turn: 0 }],
    }
    const seat = sitOnTop(spec, couch).seats[0]
    expect(seat.socket).toBe('cushion')
    expect(seat.y).toBe(0.3)
  })

  test('a very tall thing still saves', () => {
    const seat = sitOnTop({ use: null }, () => 40).seats[0]
    expect(seat.y).toBe(MAX_SEAT_OFFSET)
  })
})

describe('what a body can play by name', () => {
  test('the four, the seats, and nothing else', () => {
    expect(asBodyClip('walk')).toBe('walk')
    expect(asBodyClip('chair')).toBe('chair')
    expect(asBodyClip('wave')).toBeNull()
    expect(asBodyClip(null)).toBeNull()
  })
})
