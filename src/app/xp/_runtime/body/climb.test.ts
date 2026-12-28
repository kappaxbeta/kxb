import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { parseXp } from '@kxb/xp'
import { buildSolids, EYE_HEIGHT, step, WALK_PACE } from '@kxb/xp/engine'
import { CLIMB_SETTLE, climbLeft } from '@/app/xp/_runtime/body/climb'
import { motionFor, type Motion } from '@/app/xp/_runtime/body/motion'

describe('what is left of a climb', () => {
  test('a stair opens a gap and the gap closes', () => {
    let left = climbLeft(0, 1, 1 / 60)
    expect(left).toBeGreaterThan(0.7)
    expect(left).toBeLessThan(1)
    for (let i = 0; i < 60; i++) left = climbLeft(left, 0, 1 / 60)
    expect(left).toBe(0)
  })

  test('it closes at the same speed whatever the frame rate', () => {
    const after = (hz: number) => {
      let left = 1
      for (let i = 0; i < hz / 10; i++) left = climbLeft(left, 0, 1 / hz)
      return left
    }
    expect(after(30)).toBeCloseTo(after(120), 6)
  })

  test('a body on the flat is drawn where it stands', () => {
    expect(climbLeft(0, 0, 1 / 60)).toBe(0)
  })
})

/**
 * The level it was reported on, walked by the real controller.
 *
 * The camera line is the one in `player.tsx`, written out because that one lives
 * in a frame loop no test can run.
 */
describe('walking the first staircase of ladder-run', () => {
  const file = path.join(process.cwd(), 'public', 'xp', 'xps', 'ladder-run.xp.json')
  const parsed = parseXp(JSON.parse(readFileSync(file, 'utf8')))
  if (!parsed.ok) throw new Error('ladder-run does not parse')
  const solids = buildSolids(parsed.document.world)

  const walk = (hz: number) => {
    const delta = 1 / hz
    let position = { x: 0, y: 2 + EYE_HEIGHT, z: 0 }
    let velocityY = 0
    let grounded = false
    let jumps = 0
    let eye = position.y
    let left = 0
    let motion: Motion = 'walk'
    let stairs = 0
    let leap = 0
    let was = 0
    const played = new Set<Motion>()

    while (position.x < 19) {
      const result = step({
        position,
        velocityY,
        grounded,
        jumps,
        moveX: WALK_PACE * delta,
        moveZ: 0,
        jump: false,
        delta,
        isSolid: solids.isSolid,
        topOf: solids.topOf,
        floorY: -12,
      })
      ;({ position, velocityY, grounded, jumps } = result)
      if (result.climbed > 0) stairs += 1

      eye =
        position.y < eye
          ? position.y
          : eye + (position.y - eye) * (1 - Math.exp(-delta / CLIMB_SETTLE))
      left = climbLeft(left, result.climbed, delta)

      const inPicture = position.y - left - eye
      leap = Math.max(leap, Math.abs(inPicture - was))
      was = inPicture

      motion = motionFor({ speed: WALK_PACE, grounded, velocityY }, motion)
      played.add(motion)
    }
    return { stairs, leap, played }
  }

  for (const hz of [30, 60, 120]) {
    test(`the body holds still in the picture at ${hz} frames a second`, () => {
      const { stairs, leap } = walk(hz)
      // Or the test would pass on a level with its stairs taken out.
      expect(stairs).toBe(2)
      // It was 0.76 of a cell.
      expect(leap).toBeLessThan(0.01)
    })
  }

  test('and it walks the whole way, with no jump on a stair', () => {
    expect([...walk(60).played]).toEqual(['walk'])
  })
})
