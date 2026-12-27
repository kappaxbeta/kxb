import { describe, expect, it } from 'bun:test'
import { STRIDE_DOWN, STRIDE_UP, stepStride, type Stride } from '@/app/world/lounge/_sim/stride'

const STILL: Stride = { x: 0, z: 0 }
const WALK = 7
const SPRINT = 13

/** Seconds until the stride is what was asked for. */
function secondsTo(from: Stride, want: Stride, fps: number): number {
  let stride = from
  let frames = 0
  while ((stride.x !== want.x || stride.z !== want.z) && frames < 1000) {
    stride = stepStride(stride, want, 1 / fps)
    frames++
  }
  return frames / fps
}

describe('stepStride', () => {
  it('moves on the very first frame, but not at full speed', () => {
    const first = stepStride(STILL, { x: WALK, z: 0 }, 1 / 60)

    expect(first.x).toBeGreaterThan(1)
    expect(first.x).toBeLessThan(WALK)
  })

  it('is quick enough not to be lag', () => {
    expect(secondsTo(STILL, { x: WALK, z: 0 }, 60)).toBeLessThanOrEqual(0.12)
    expect(secondsTo(STILL, { x: SPRINT, z: 0 }, 60)).toBeLessThanOrEqual(0.2)
    expect(secondsTo({ x: WALK, z: 0 }, STILL, 60)).toBeLessThanOrEqual(0.1)
  })

  it('takes the same time on a slow phone and a fast desktop', () => {
    const phone = secondsTo(STILL, { x: SPRINT, z: 0 }, 30)
    const desktop = secondsTo(STILL, { x: SPRINT, z: 0 }, 144)

    // Within the one frame a 30fps clock cannot see inside of.
    expect(Math.abs(phone - desktop)).toBeLessThanOrEqual(1 / 30)
  })

  it('arrives exactly, rather than approaching for ever', () => {
    let stride = STILL
    for (let i = 0; i < 60; i++) stride = stepStride(stride, { x: 0, z: -WALK }, 1 / 60)

    expect(stride).toEqual({ x: 0, z: -WALK })
  })

  it('turns round through a stop rather than through a teleport', () => {
    let stride: Stride = { x: WALK, z: 0 }
    const speeds: number[] = []
    for (let i = 0; i < 30; i++) {
      stride = stepStride(stride, { x: -WALK, z: 0 }, 1 / 60)
      speeds.push(stride.x)
    }

    expect(speeds.at(-1)).toBe(-WALK)
    for (let i = 1; i < speeds.length; i++) {
      expect(speeds[i - 1] - speeds[i]).toBeLessThanOrEqual(STRIDE_UP / 60 + 1e-9)
    }
  })

  it('stops a walk inside a third of a block', () => {
    expect((WALK * WALK) / (2 * STRIDE_DOWN)).toBeLessThan(1 / 3)
  })
})
