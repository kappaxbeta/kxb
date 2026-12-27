import { describe, expect, test } from 'bun:test'
import { flick, type Sample } from './throw'

const HEIGHT = 844

describe('flick', () => {
  test('a quick flick up the screen bowls', () => {
    const samples: Sample[] = [0, 1, 2, 3, 4].map((i) => ({ t: i * 25, x: 200, y: 700 - i * 80 }))
    const launch = flick(samples, HEIGHT, 0)
    expect(launch).not.toBeNull()
    expect(launch!.vz).toBeLessThan(-5)
  })

  test('a flick delivered as sparse, far-apart events still bowls', () => {
    // What a loaded phone sends: the moves arrive 200ms apart, the last one alone in the window.
    const samples: Sample[] = [
      { t: 0, x: 200, y: 700 },
      { t: 60, x: 202, y: 560 },
      { t: 260, x: 210, y: 380 },
    ]
    expect(flick(samples, HEIGHT, 0)).not.toBeNull()
  })

  test('sliding sideways to line up does not bowl', () => {
    const samples: Sample[] = [0, 1, 2, 3, 4].map((i) => ({ t: i * 40, x: 100 + i * 40, y: 700 }))
    expect(flick(samples, HEIGHT, 0)).toBeNull()
  })

  test('a flick that curves right at the end hooks right', () => {
    const samples: Sample[] = [
      { t: 0, x: 200, y: 700 },
      { t: 20, x: 200, y: 640 },
      { t: 40, x: 200, y: 580 },
      { t: 60, x: 205, y: 520 },
      { t: 80, x: 225, y: 470 },
      { t: 100, x: 260, y: 430 },
    ]
    expect(flick(samples, HEIGHT, 0)!.spin).toBeGreaterThan(0.2)
  })
})
