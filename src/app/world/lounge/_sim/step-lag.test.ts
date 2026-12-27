import { describe, expect, it } from 'bun:test'
import { EYE_HEIGHT, step } from '@/app/world/lounge/_sim/physics'
import { type Climb, stepLag } from '@/app/world/lounge/_sim/step-lag'

const FLAT: Climb = { wasGrounded: true, grounded: true, riding: false, rise: 0 }

describe('stepLag', () => {
  it('eases a walk onto a block that the physics takes in one frame', () => {
    const dt = 1 / 60
    let position = { x: 0, y: EYE_HEIGHT, z: 0 }
    let velocityY = 0
    let grounded = true
    let gap = 0
    let drawn = position.y
    let worstTrue = 0
    let worstDrawn = 0

    for (let i = 0; i < 60; i++) {
      const result = step({
        position,
        velocityY,
        moveX: 7 * dt,
        moveZ: 0,
        jump: false,
        grounded,
        delta: dt,
        isSolid: (x, y) => y === 0 && x >= 2,
      })
      const rise = result.position.y - position.y
      gap = stepLag(gap, { wasGrounded: grounded, grounded: result.grounded, riding: false, rise }, dt)

      worstTrue = Math.max(worstTrue, rise)
      worstDrawn = Math.max(worstDrawn, result.position.y - gap - drawn)
      drawn = result.position.y - gap
      position = result.position
      velocityY = result.velocityY
      grounded = result.grounded
    }

    expect(worstTrue).toBeCloseTo(1)
    expect(worstDrawn).toBeLessThan(0.3)
    // And it gets there.
    expect(drawn).toBeCloseTo(1 + EYE_HEIGHT)
  })

  it('settles at the same rate whatever the frame rate', () => {
    const after = (fps: number) => {
      let gap = 1
      for (let i = 0; i < fps / 10; i++) gap = stepLag(gap, FLAT, 1 / fps)
      return gap
    }

    expect(after(30)).toBeCloseTo(after(120), 5)
  })

  it('leaves a jump, a landing, a lift and a teleport alone', () => {
    const dt = 1 / 60

    expect(stepLag(0, { ...FLAT, grounded: false, rise: 0.14 }, dt)).toBe(0)
    expect(stepLag(0, { ...FLAT, wasGrounded: false, rise: 0.14 }, dt)).toBe(0)
    expect(stepLag(0, { ...FLAT, riding: true, rise: 0.05 }, dt)).toBe(0)
    expect(stepLag(0, { ...FLAT, rise: 12 }, dt)).toBe(0)
  })

  it('never falls further than one step behind on a staircase', () => {
    let gap = 0
    for (let i = 0; i < 20; i++) gap = stepLag(gap, { ...FLAT, rise: 1 }, 1 / 60)

    expect(gap).toBeLessThanOrEqual(1.05)
  })
})
