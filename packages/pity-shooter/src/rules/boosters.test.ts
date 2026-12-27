import { describe, expect, test } from 'bun:test'
import { growIsland, seeded, type StandKind } from '../world'
import { begin, boosted, join, newMatch, step } from './index'
import { ARSENAL } from './weapons'

/** One person on an island, able to be put on top of any pickup. */
function arena() {
  const match = newMatch(growIsland(7), { seats: 1, skill: 'soft', time: 600, target: 99 }, seeded(3))
  const you = join(match, 'you', 'YOU', 'self')
  begin(match)
  const wait = (seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) step(match, 1 / 60)
  }
  const standOn = (kind: StandKind) => {
    const stand = match.island.stands.find((one) => one.kind === kind && match.gone[one.id] <= match.now)!
    Object.assign(you.body, { x: stand.x, y: stand.y, z: stand.z, vx: 0, vy: 0, vz: 0, grounded: true })
    step(match, 1 / 60)
    return stand
  }
  // Past the moment after arriving when the gun is still coming up.
  wait(0.3)
  return { match, you, wait, standOn }
}

/** Seconds of running in a straight line on flat ground, as a speed. */
function topSpeed(a: ReturnType<typeof arena>): number {
  a.you.drive.ahead = 1
  a.you.drive.yaw = a.you.yaw
  let best = 0
  for (let index = 0; index < 40; index += 1) {
    step(a.match, 1 / 60)
    best = Math.max(best, Math.hypot(a.you.body.vx, a.you.body.vz))
  }
  a.you.drive.ahead = 0
  return best
}

describe('boosters', () => {
  test('overdrive hits twice as hard, and stops', () => {
    const { match, you, wait, standOn } = arena()
    standOn('overdrive')
    expect(boosted(you, 'overdrive', match.now)).toBe(true)
    you.drive.fire = true
    step(match, 1 / 60)
    you.drive.fire = false
    expect(match.cues.findLast((cue) => cue.type === 'shot')).toMatchObject({ strong: true })
    wait(11)
    expect(boosted(you, 'overdrive', match.now)).toBe(false)
  })

  test('haste is faster', () => {
    const plain = topSpeed(arena())
    const quick = arena()
    quick.you.until.haste = quick.match.now + 10
    expect(topSpeed(quick)).toBeGreaterThan(plain * 1.3)
  })

  test('wings jump more often and come down later', () => {
    const airtime = (wings: boolean) => {
      const { match, you } = arena()
      if (wings) you.until.wings = match.now + 30
      let steps = 0
      you.drive.jump = true
      do {
        step(match, 1 / 60)
        steps += 1
      } while (!you.body.grounded && steps < 600)
      return steps
    }
    expect(airtime(true)).toBeGreaterThan(airtime(false) * 1.2)
  })

  test('a heart is left for somebody who needs it; a shield breaks before you do', () => {
    const { match, you, standOn } = arena()
    const heart = standOn('heart')
    expect(match.gone[heart.id]).toBe(0)
    you.health = 30
    standOn('heart')
    expect(you.health).toBe(80)
    standOn('shield')
    expect(you.shield).toBe(50)
  })

  test('a thing that was taken is gone, and then it is back', () => {
    const { match, wait, standOn, you } = arena()
    const stand = standOn('haste')
    expect(match.gone[stand.id]).toBeGreaterThan(match.now)
    Object.assign(you.body, { x: 0, z: 0 })
    wait(21)
    expect(match.gone[stand.id]).toBe(0)
  })

  test('a found gun runs out and leaves you the blaster', () => {
    const { match, you, standOn, wait } = arena()
    standOn('rail')
    expect(you).toMatchObject({ holding: 'rail', ammo: ARSENAL.rail.ammo })
    for (let shot = 0; shot < ARSENAL.rail.ammo; shot += 1) {
      you.drive.fire = true
      step(match, 1 / 60)
      you.drive.fire = false
      wait(ARSENAL.rail.wait + 0.05)
    }
    expect(you).toMatchObject({ holding: 'blaster', special: null })
  })
})
