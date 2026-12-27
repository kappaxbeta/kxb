import { describe, expect, it } from 'bun:test'
import { gaitOver } from '@/app/world/lounge/_sim/gait'
import type { Gait } from '@/domain/lounge/avatars'

/** Ordinary phone frames: mostly sixty a second, some dropped. */
const FRAMES = [0.0167, 0.0151, 0.0333, 0.0182, 0.0167, 0.05, 0.0159, 0.0333, 0.0174]

describe('gaitOver', () => {
  it('is a walk at walking pace, on every frame', () => {
    expect(FRAMES.map((dt) => gaitOver(7 * dt, dt, null))).toEqual(FRAMES.map(() => 'walk'))
  })

  it('is a run at a sprint, on every frame', () => {
    expect(FRAMES.map((dt) => gaitOver(13 * dt, dt, null))).toEqual(FRAMES.map(() => 'run'))
  })

  it('walks again after a run, rather than staying in it', () => {
    expect(gaitOver(7 / 60, 1 / 60, 'run')).toBe('walk')
  })

  it('does not chatter at a speed that sits on the line', () => {
    const speeds = [10.1, 9.9, 10.2, 9.8, 10.1, 9.7]
    let was: Gait | null = null
    const seen = speeds.map((speed) => (was = gaitOver(speed / 60, 1 / 60, was)))

    expect(seen).toEqual(speeds.map(() => 'run'))
  })

  it('is neither, standing still', () => {
    expect(gaitOver(0, 1 / 60, null)).toBeNull()
    expect(gaitOver(0, 0, 'run')).toBeNull()
  })
})
