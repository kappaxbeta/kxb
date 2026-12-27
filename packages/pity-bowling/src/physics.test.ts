import { describe, expect, test } from 'bun:test'
import { BALL_RADIUS, HEAD_PIN_Z } from './lane'
import {
  keepStanding,
  knocked,
  newWorld,
  quiet,
  release,
  standing,
  step,
  type World,
} from './physics'

/** Roll a ball and run the lane until it goes quiet. */
function bowl(launch: { x: number; speed: number; angle?: number; spin?: number }, world = newWorld()): World {
  const angle = launch.angle ?? 0
  release(world, {
    x: launch.x,
    y: BALL_RADIUS,
    z: 0.3,
    vx: Math.sin(angle) * launch.speed,
    vy: 0,
    vz: -Math.cos(angle) * launch.speed,
    spin: launch.spin ?? 0,
  })
  for (let t = 0; t < 15; t += 1 / 240) {
    step(world, 1 / 240)
    if (t > 1 && quiet(world)) break
  }
  return world
}

describe('the lane', () => {
  test('a ball off the edge drops into the gutter and touches nothing', () => {
    const world = bowl({ x: 0.45, speed: 8, angle: 0.03 })
    expect(world.ball.gutter).toBe(true)
    expect(knocked(world, 10)).toBe(0)
  })

  test('the pity bumpers keep that same ball on the lane', () => {
    const world = newWorld()
    world.bumpers = true
    bowl({ x: 0.45, speed: 8, angle: 0.03 }, world)
    expect(world.ball.gutter).toBe(false)
    expect(knocked(world, 10)).toBeGreaterThan(0)
  })

  test('a ball into the pocket takes most of the rack', () => {
    const world = bowl({ x: 0.3, speed: 8.5, spin: -0.35 })
    expect(knocked(world, 10)).toBeGreaterThanOrEqual(8)
  })

  test('the pocket strikes some of the time across a spread of entries', () => {
    let strikes = 0
    for (let x = 0.2; x <= 0.32; x += 0.01) {
      if (knocked(bowl({ x, speed: 8.5, spin: -0.35 }), 10) === 10) strikes += 1
    }
    expect(strikes).toBeGreaterThan(0)
  })

  test('a hook curves the ball the way it spins', () => {
    const left = newWorld()
    release(left, { x: 0, y: BALL_RADIUS, z: 0, vx: 0, vy: 0, vz: -8, spin: -0.5 })
    while (left.ball.z > HEAD_PIN_Z + 2) step(left, 1 / 240)
    expect(left.ball.x).toBeLessThan(-0.05)
  })

  test('a ball dropped from a hand lands, bounces low, and rolls', () => {
    const world = newWorld()
    release(world, { x: 0, y: 0.9, z: 0.2, vx: 0, vy: 0, vz: -6, spin: 0 })
    let landed = false
    for (let t = 0; t < 1; t += 1 / 240) {
      step(world, 1 / 240)
      if (world.ball.y <= BALL_RADIUS + 1e-3) landed = true
    }
    expect(landed).toBe(true)
    expect(world.ball.crossed).toBe(true)
    expect(world.ball.vz).toBeLessThan(-5)
  })

  test('the sweep clears fallen pins and stands the rest back up', () => {
    const world = bowl({ x: 0.3, speed: 8.5, spin: -0.35 })
    const left = world.pins.filter(standing).length
    keepStanding(world)
    expect(world.pins.length).toBe(left)
    expect(world.pins.every((pin) => pin.tilt === 0 && pin.state === 'up')).toBe(true)
  })

  test('the same throw knocks the same pins - no hidden randomness', () => {
    const a = bowl({ x: 0.27, speed: 8, spin: -0.3 })
    const b = bowl({ x: 0.27, speed: 8, spin: -0.3 })
    expect(a.pins.map((pin) => pin.state)).toEqual(b.pins.map((pin) => pin.state))
  })
})
