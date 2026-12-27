import { describe, expect, test } from 'bun:test'
import { tip } from './flipper'
import { advance, newWorld, type World } from './physics'
import { ARCH, BALL_RADIUS, BUMPERS, FIELD, LANE } from './table'

/**
 * The table, played with no screen: the things a player would notice first if
 * they were wrong. A ball that falls between resting flippers drains; one
 * that lands on a flipper goes up the table when it is flipped; a full pull
 * on the plunger gets the ball out of the lane and onto the field; and a
 * minute of somebody mashing both buttons never puts the ball through a wall.
 */

function drop(world: World, x: number, y: number): void {
  world.ball = { x, y, vx: 0, vy: 0 }
}

function until(world: World, seconds: number, done: () => boolean): boolean {
  for (let time = 0; time < seconds; time += 1 / 60) {
    advance(world, 1 / 60)
    if (done()) return true
  }
  return false
}

describe('the table', () => {
  test('a ball down the middle drains between resting flippers', () => {
    const world = newWorld()
    drop(world, 0, 5.5)
    expect(until(world, 3, () => !world.live)).toBe(true)
  })

  test('the mercy post stops the same ball', () => {
    const world = newWorld()
    world.mercy = true
    drop(world, 0, 5.5)
    expect(until(world, 4, () => !world.live)).toBe(false)
  })

  test('a flip sends a ball on the flipper up the table', () => {
    const world = newWorld()
    const left = world.flippers[0]
    const end = tip(left)
    drop(world, (left.spec.pivot.x + end.x) / 2 + 0.2, 3.4)
    advance(world, 0.12)
    left.held = true
    expect(until(world, 1.2, () => world.ball.y > 9)).toBe(true)
  })

  test('a full pull gets the ball out of the lane and onto the field', () => {
    const world = newWorld()
    world.plunger.pulling = true
    advance(world, 1.2)
    world.plunger.pulling = false
    const out = until(world, 3, () => world.ball.x < LANE.inner - 0.5)
    expect(out).toBe(true)
    expect(world.events.some((event) => event.kind === 'launch')).toBe(true)
  })

  test('a ball on a bumper is kicked off it', () => {
    const world = newWorld()
    drop(world, BUMPERS[2].x + 0.1, BUMPERS[2].y + 1.2)
    expect(until(world, 1, () => world.events.some((event) => event.kind === 'bumper'))).toBe(true)
  })

  test('a minute of flailing never puts the ball through a wall', () => {
    let seed = 7
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let game = 0; game < 6; game += 1) {
      const world = newWorld()
      world.plunger.pulling = true
      advance(world, 0.4 + random() * 0.8)
      world.plunger.pulling = false
      for (let frame = 0; frame < 60 * 60 && world.live; frame += 1) {
        if (frame % 9 === 0) {
          world.flippers[0].held = random() < 0.45
          world.flippers[1].held = random() < 0.45
        }
        advance(world, 1 / 60)
        const { x, y } = world.ball
        expect(x).toBeGreaterThan(FIELD.left - BALL_RADIUS)
        expect(x).toBeLessThan(LANE.outer + BALL_RADIUS)
        expect(y).toBeLessThan(ARCH.y + ARCH.r + BALL_RADIUS)
      }
    }
  })
})
