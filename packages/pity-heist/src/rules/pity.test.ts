import { describe, expect, test } from 'bun:test'
import { growNight } from '../night'
import { ENOUGH, onMat, patienceOf, reachOf } from './index'
import { heistOf, put, who } from './testing'

/** Puts somebody right under a guard's nose until they are taken along. */
function getCaught(night: ReturnType<typeof heistOf>, id: string): void {
  const thief = night.heist.thieves.find((one) => one.id === id)!
  night.run(3, () => {
    const guard = night.heist.guards.find((one) => one.mind === 'round')!
    if (thief.held < 0 && !night.cues.some((cue) => cue.type === 'caught' && cue.who === id)) put(thief, { x: guard.x + guard.fx * 0.8, y: guard.y + guard.fy * 0.8 })
  })
}

describe('getting caught', () => {
  test('takes a moment in the light, and stepping out of it is forgiven', () => {
    const night = heistOf(2)
    const thief = night.heist.thieves[0]
    const guard = night.heist.guards[0]
    night.run(0.2, () => put(thief, { x: guard.x + guard.fx, y: guard.y + guard.fy }))
    expect(thief.meter).toBeGreaterThan(0)
    expect(thief.held).toBe(-1)
    put(thief, growNight(5).plan.mat)
    night.run(3)
    expect(thief.meter).toBe(0)
    expect(night.heist.alert).toBe(0)
  })

  test('is a walk to the exit and a biscuit', () => {
    const night = heistOf(2)
    getCaught(night, 't0')
    const thief = night.heist.thieves[0]
    expect(night.cues.some((cue) => cue.type === 'caught')).toBe(true)
    night.run(20)
    expect(night.cues.some((cue) => cue.type === 'freed' && cue.who === 't0')).toBe(true)
    expect(onMat(growNight(5), thief)).toBe(true)
    expect([thief.held, thief.biscuits, night.heist.biscuits]).toEqual([-1, 1, 1])
  })

  test('leaves the loot where it fell', () => {
    const night = heistOf(2)
    const hands = who(night.heist, 'hands')
    const bag = night.heist.bags[0]
    bag.by = hands.id
    getCaught(night, hands.id)
    expect(bag.by).toBe('')
    expect(bag.out).toBe(false)
    expect(onMat(growNight(5), bag)).toBe(false)
  })

  test('makes the next guard more alert, and the fifth time is the alarm', () => {
    const night = heistOf(2)
    for (let time = 1; time <= ENOUGH; time += 1) {
      night.cues.length = 0
      const before = { reach: reachOf(night.heist.alert), patience: patienceOf(night.heist.alert) }
      getCaught(night, 't0')
      expect(night.heist.alert).toBe(time)
      expect(reachOf(night.heist.alert)).toBeGreaterThan(before.reach)
      expect(patienceOf(night.heist.alert)).toBeLessThan(before.patience)
      expect(night.heist.alarm >= 0).toBe(time === ENOUGH)
      if (time < ENOUGH) night.run(20)
    }
  })

  test('the guard goes back to work afterwards', () => {
    const night = heistOf(2)
    getCaught(night, 't0')
    night.run(45)
    expect(night.heist.guards.every((guard) => guard.mind === 'round')).toBe(true)
  })
})
