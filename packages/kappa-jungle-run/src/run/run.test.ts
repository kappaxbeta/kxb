import { describe, expect, test } from 'bun:test'
import { Course, regionAt, REGIONS, seeded, topAt, type Slab } from '../course'
import { CAREFUL, CHARGE, FULL, newHands, newRun, runner, SPILL, step, type Cue, type Run } from '.'

function play(run: Run, seconds: number, each?: (run: Run, hands: ReturnType<typeof newHands>) => void, hands = newHands()): Cue[] {
  const cues: Cue[] = []
  run.phase = 'going'
  for (let n = 0; n < seconds * 120 && run.phase === 'going'; n += 1) {
    each?.(run, hands)
    step(run, hands)
    cues.push(...run.cues.splice(0))
  }
  return cues
}

/** Runs somebody careful over a course and says where he fell. */
function cross(seed: number, far: number): string | null {
  const run = newRun(seed)
  const drive = runner(CAREFUL, seeded(seed))
  let fell: string | null = null
  play(run, 600, (now, hands) => {
    if (now.s >= far) now.phase = 'over'
    drive(now, hands)
    if (now.lift && !fell) fell = `seed ${seed}: ${now.course.laid.findLast((one) => one.s <= now.lift!.from.s + 1)?.name} at ${now.lift.from.s.toFixed(0)} m`
  })
  return run.s >= far ? fell : (fell ?? `seed ${seed}: stopped at ${run.s.toFixed(0)} m`)
}

describe('the course', () => {
  test('three hundred different ones can all be crossed without one fall', () => {
    const falls = Array.from({ length: 300 }, (_, seed) => cross(seed + 1000, 900)).filter(Boolean)
    expect(falls).toEqual([])
  }, 60_000)

  test('and still can a long way out, where he is fastest', () => {
    const falls = Array.from({ length: 12 }, (_, seed) => cross(seed + 5000, 7000)).filter(Boolean)
    expect(falls).toEqual([])
  }, 60_000)

  test('the same seed grows the same one, another seed another', () => {
    const shape = (seed: number) => {
      const course = new Course(seed)
      course.reach(1500)
      return JSON.stringify([course.slabs, course.walls, course.blocks, course.orbs])
    }
    expect(shape(7)).toBe(shape(7))
    expect(shape(7)).not.toBe(shape(8))
  })

  test('uses every figure, never ends, and does not keep what is behind', () => {
    const run = newRun(3)
    const names = new Set<string>()
    for (let s = 0; s < 20_000; s += 100) {
      run.course.reach(s + 170)
      run.course.forget(s - 30)
      expect(run.course.slabs.at(-1)!.s1).toBeGreaterThan(s + 100)
      expect(run.course.slabs.length).toBeLessThan(80)
    }
    for (const one of run.course.laid) names.add(one.name)
    expect(names.size).toBe(10)
  })

  test('goes through the four parts of the jungle and round again', () => {
    expect([0, 1, 2, 3, 4].map((n) => regionAt(n * 350 + 1).id)).toEqual([...REGIONS.map((one) => one.id), 'morning'])
  })
})

describe('the moves', () => {
  test('a jump, one flap of the wings, and no third', () => {
    const run = newRun(1)
    let presses = 0
    const cues = play(run, 0.7, (now, hands) => {
      hands.hold = true
      if (presses < 3 && now.t > presses * 0.2) {
        hands.jump = true
        presses += 1
      }
    })
    expect(cues.filter((cue) => cue.type === 'jump')).toHaveLength(1)
    expect(cues.filter((cue) => cue.type === 'flap')).toHaveLength(1)
  })

  test('holding on after the flap glides, and is slower down', () => {
    const height = (hold: boolean) => {
      const run = newRun(1)
      run.ground = null
      run.y += 12
      run.flaps = 0
      run.aloft = 1
      play(run, 0.7, (_, hands) => void (hands.hold = hold))
      return run.y
    }
    expect(height(true)).toBeGreaterThan(height(false) + 3)
  })

  test('an edge missed by a little is pulled up on; missed by a lot it is not', () => {
    const into = (under: number) => {
      const run = newRun(1)
      const slab = run.course.slabs.find((one) => one.s0 > 16)!
      Object.assign(run, { ground: null, s: slab.s0 - 0.2, x: slab.x, y: slab.y - under, vy: -2, aloft: 1, flaps: 0 })
      const cues = play(run, 0.1)
      return { grabbed: cues.some((cue) => cue.type === 'grab'), stopped: run.stopped }
    }
    expect(into(0.4)).toEqual({ grabbed: true, stopped: false })
    expect(into(1.4)).toEqual({ grabbed: false, stopped: true })
  })

  test('a branch is slid under, and hurts standing up', () => {
    const under = (duck: boolean) => {
      const run = newRun(1)
      run.aura = 40
      const y = run.y
      ;(run.course.blocks as unknown[]).push({ id: -1, kind: 'branch', s0: 3, s1: 3.7, x: 0, half: 3, y0: y + 1.12, y1: y + 3.4, hit: false, seed: 0 })
      let done = false
      const cues = play(run, 0.6, (now, hands) => {
        if (duck && !done && now.s > 1.5) done = hands.duck = true
      })
      return { bumped: cues.some((cue) => cue.type === 'bump'), aura: run.aura - run.found }
    }
    expect(under(true)).toEqual({ bumped: false, aura: 40 })
    expect(under(false)).toEqual({ bumped: true, aura: 40 - SPILL })
  })
})

describe('aura', () => {
  test('balls on the way are collected and counted, and make charges', () => {
    const run = newRun(1)
    run.aura = CHARGE - 2
    const cues = play(run, 1.6)
    expect(run.found).toBe(4)
    expect(run.aura).toBe(CHARGE + 2)
    expect(cues.filter((cue) => cue.type === 'charge')).toHaveLength(1)
  })

  test('there is a most that can be carried, but not a most that can be found', () => {
    const run = newRun(1)
    run.aura = FULL
    play(run, 1.6)
    expect(run.aura).toBe(FULL)
    expect(run.found).toBe(4)
  })

  test('a charge catches a fall and puts him down on something solid', () => {
    const run = newRun(4)
    let landed: Slab | null = null
    const cues = play(run, 8, (now) => {
      if (now.ground && now.s > 20) {
        landed ??= now.ground
        now.phase = 'over'
      }
    })
    expect(cues.filter((cue) => cue.type === 'rescue')).toHaveLength(1)
    expect(landed).not.toBeNull()
    expect(run.y).toBeCloseTo(topAt(landed!, run.s), 1)
  })

  test('without one a fall is the end, and says how far it was', () => {
    const run = newRun(4)
    run.aura = 0
    for (const orb of run.course.orbs) orb.taken = true
    const over = play(run, 20).find((cue) => cue.type === 'over')
    expect(run.phase).toBe('over')
    expect(over).toMatchObject({ far: Math.floor(run.s), found: 0 })
    expect(run.s).toBeGreaterThan(16)
  })

  test('hitting an edge face first and landing lower down does not leave him standing there', () => {
    const run = newRun(1)
    Object.assign(run, { ground: null, stopped: true, speed: 0, y: run.y + 1, aloft: 1 })
    play(run, 1.2)
    expect(run.stopped).toBe(false)
    expect(run.speed).toBeGreaterThan(5)
  })
})
