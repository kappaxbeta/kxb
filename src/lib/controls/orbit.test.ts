import { describe, expect, test } from 'bun:test'
import { orbitFacing } from '@/lib/controls/orbit'
import { wrapAngle } from '@/lib/controls/steer'

/** Long enough for the ease to have arrived. */
function settle(facing: number, yaw: number, forward: number, strafe: number): number {
  let now = facing
  for (let frame = 0; frame < 120; frame++) now = orbitFacing(now, yaw, forward, strafe, 1 / 60)
  return now
}

describe('orbitFacing', () => {
  test('standing still, the camera goes round a body that does not turn', () => {
    for (const yaw of [0, 1, -2, 3]) expect(orbitFacing(0.7, yaw, 0, 0, 1 / 60)).toBe(0.7)
  })

  test('faces where the push goes, from the camera', () => {
    // A yaw of zero looks down -z, so right is +x and back is +z.
    expect(Math.abs(settle(1, 0, 1, 0))).toBeCloseTo(Math.PI, 5)
    expect(settle(1, 0, -1, 0)).toBeCloseTo(0, 5)
    expect(settle(1, 0, 0, 1)).toBeCloseTo(Math.PI / 2, 5)
    expect(settle(1, 0, 0, -1)).toBeCloseTo(-Math.PI / 2, 5)
  })

  test('and the camera turning turns the push with it', () => {
    for (const yaw of [0.4, -1.3, 2.8]) {
      expect(wrapAngle(settle(0, yaw, -1, 0) - yaw)).toBeCloseTo(0, 5)
    }
  })

  test('takes the short way round', () => {
    // Pushing back faces the camera's own yaw: from 3 to -3 is 0.28 over the
    // seam, or nearly a full turn the other way.
    const step = wrapAngle(orbitFacing(3, -3, -1, 0, 1 / 60) - 3)
    expect(step).toBeGreaterThan(0)
    expect(step).toBeLessThan(0.1)
  })

  test('a long frame arrives rather than overshooting', () => {
    expect(orbitFacing(0, 0, 0, 1, 1)).toBeCloseTo(Math.PI / 2, 10)
  })
})
