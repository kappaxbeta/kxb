import { describe, expect, it } from 'bun:test'
import { DEAD_ZONE, stickPush } from '@/app/world/lounge/_hud/stick-push'

const hard = (x: number, y: number) => {
  const push = stickPush(x, y)
  return Math.hypot(push.x, push.y)
}

describe('stickPush', () => {
  it('is full speed at the rim, and anywhere past it', () => {
    for (const reach of [1, 1.1, 1.3, 2, 4]) expect(hard(reach, 0)).toBeCloseTo(1)
  })

  it('is no faster on a diagonal', () => {
    expect(hard(1, 1)).toBeCloseTo(1)
  })

  it('never gets slower for pushing further', () => {
    let before = 0
    for (let reach = 0; reach < 3; reach += 0.05) {
      const now = hard(reach * 0.6, reach * 0.8)
      expect(now).toBeGreaterThanOrEqual(before - 1e-9)
      before = now
    }
  })

  it('ignores a resting thumb and starts from nothing', () => {
    expect(stickPush(DEAD_ZONE / 2, 0)).toEqual({ x: 0, y: 0 })
    expect(hard(DEAD_ZONE + 0.01, 0)).toBeLessThan(0.02)
  })

  it('keeps the direction', () => {
    const push = stickPush(-0.3, 0.6)
    expect(Math.atan2(push.y, push.x)).toBeCloseTo(Math.atan2(0.6, -0.3))
  })
})
