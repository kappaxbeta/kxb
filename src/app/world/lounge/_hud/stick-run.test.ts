import { describe, expect, it } from 'bun:test'
import { runsAt } from '@/app/world/lounge/_hud/stick-run'

/** How often a run of thumb positions changes its mind. */
function flips(reaches: readonly number[], running: boolean): number {
  let count = 0
  for (const reach of reaches) {
    const next = runsAt(reach, running)
    if (next !== running) count++
    running = next
  }
  return count
}

/** A thumb resting on the rim, shaking a few pixels either way. */
const TREMOR = [0.98, 1.03, 0.97, 1.05, 1.01, 0.96, 1.06, 0.99, 1.04]

describe('runsAt', () => {
  it('does not flip while a thumb shakes on the rim', () => {
    expect(flips(TREMOR, false)).toBe(0)
    expect(flips(TREMOR, true)).toBe(0)
  })

  it('runs on a clear reach past the ring', () => {
    expect(runsAt(1.2, false)).toBe(true)
  })

  it('walks again once the thumb is back inside', () => {
    expect(runsAt(0.9, true)).toBe(false)
    expect(runsAt(0, true)).toBe(false)
  })
})
