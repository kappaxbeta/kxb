import { describe, expect, test } from 'bun:test'
import { blocksFromPlacements } from '@/domain/scenes/world-import'
import { GROUND_SET_IDS, groundOfSet, groundSetBlocks } from '@/domain/scenes/ground-sets'
import { drawn, levelAt, planOf, standingAt } from '@/domain/studio/floor-plan'

const room = planOf(
  blocksFromPlacements(groundSetBlocks(groundOfSet(GROUND_SET_IDS['living-room'])!)).blocks,
)
const STAGE = { width: 8, depth: 6 }

describe('the living room, as a floor plan', () => {
  test('the rug is stood on, and so is the seat of the sofa', () => {
    expect(standingAt(room, 0, 0, 1)).toBe(1)
    expect(standingAt(room, 0, 6, 1)).toBe(2)
  })

  test('a wall is not stood on, and neither is nowhere', () => {
    expect(standingAt(room, -8, 0, 1)).toBeNull()
    expect(standingAt(room, 40, 0, 1)).toBeNull()
  })

  test('a stage carried past the sofa stays on the floor', () => {
    expect(levelAt(room, 0, 5, STAGE, 1)).toBe(1)
  })

  test('each square is drawn once, as what it is', () => {
    const plan = drawn(room, 1)
    expect(plan.floor).toContain('M-0.5 -0.5h1v1h-1z')
    expect(plan.low).toContain('M-0.5 5.5h1v1h-1z')
    expect(plan.tall).toContain('M-8.5 -0.5h1v1h-1z')
  })
})
