import { describe, expect, test } from 'bun:test'
import { DAWN, growNight, LOOT } from '../night'
import { begin, GO, letGo, move, paceOf, SHUTTERS, won } from './index'
import { heistOf, pathTo, put, quiet, who } from './testing'

const worth = (index: number) => LOOT[growNight(5).loot[index].kind].worth

describe('the clock and the alarm', () => {
  test('dawn rings the alarm, and the shutters come down half a minute later', () => {
    const { heist, run, cues } = heistOf(2)
    quiet(heist)
    for (const thief of heist.thieves) put(thief, growNight(5).loot[0])
    heist.thieves[1].jobs = ['eyes']
    heist.left = 1
    run(1.2)
    expect(cues).toContainEqual({ type: 'alarm', why: 'dawn' })
    expect(heist.phase).toBe('night')
    run(SHUTTERS)
    expect([heist.phase, heist.ending]).toEqual(['done', 'shutters'])
  })

  test('what is out by then counts, and what is still inside does not', () => {
    const { heist, run } = heistOf(3)
    quiet(heist)
    const hands = who(heist, 'hands')
    const { mat } = growNight(5).plan
    put(who(heist, 'eyes'), growNight(5).loot[5])
    put(hands, heist.bags[0])
    run(0.2)
    put(hands, mat)
    run(0.2)
    expect(heist.bank).toBe(worth(0))
    put(hands, heist.bags[1])
    run(0.2)
    expect(heist.bags[1].by).toBe(hands.id)
    heist.left = 0
    run(SHUTTERS + 1)
    expect(heist.phase).toBe('done')
    expect(heist.bank).toBe(worth(0))
    expect(won(heist)).toBe(false)
  })

  test('the van leaves when there is enough in it and everybody is on the mat', () => {
    const { heist, run } = heistOf(2)
    quiet(heist)
    const hands = who(heist, 'hands')
    const other = heist.thieves.find((one) => one !== hands)!
    put(other, growNight(5).loot[0])
    for (let index = 0; heist.bank < growNight(5).need; index += 1) {
      put(hands, heist.bags[index])
      run(0.1)
      put(hands, growNight(5).plan.mat)
      run(0.1)
    }
    run(GO + 1)
    expect(heist.phase).toBe('night')
    put(other, growNight(5).plan.mat)
    run(GO + 0.1)
    expect([heist.phase, heist.ending, won(heist)]).toEqual(['done', 'away', true])
  })

  test('put down is put down, until you come back for it', () => {
    const { heist, run, cues } = heistOf(2)
    quiet(heist)
    const hands = who(heist, 'hands')
    const spot = { ...heist.bags[0] }
    put(hands, spot)
    run(0.1)
    letGo(heist, hands.id, cues)
    run(1)
    expect(heist.bags[0].by).toBe('')
    put(hands, growNight(5).plan.mat)
    run(0.1)
    put(hands, spot)
    run(0.1)
    expect(heist.bags[0].by).toBe(hands.id)
  })

  test('one person left on their own is not a heist', () => {
    const { heist, run } = heistOf(2)
    quiet(heist)
    heist.thieves.pop()
    run(21)
    expect(heist.ending).toBe('alone')
  })

  test('the next night is a clean one', () => {
    const { heist, run, cues } = heistOf(2)
    heist.left = 0
    run(SHUTTERS + 1)
    begin(heist, 6, cues)
    expect([heist.phase, heist.left, heist.bank, heist.alert, heist.alarm, heist.serial]).toEqual(['night', DAWN, 0, 0, -1, 2])
  })

  test('a piece can really be walked out, at the pace of whoever carries it', () => {
    const { heist, run } = heistOf(2)
    quiet(heist)
    const night = growNight(5)
    for (const door of heist.doors) door.open = true
    const hands = who(heist, 'hands')
    put(hands, heist.bags[0])
    run(0.1)
    const path = pathTo(heist, hands, night.plan.mat)
    let seconds = 0
    while (path.length > 0 && seconds < 90) {
      const [goal] = path
      if (Math.hypot(goal.x - hands.x, goal.y - hands.y) < 0.15) path.shift()
      else move(hands, night, heist, { x: (goal.x - hands.x) * 9, y: (goal.y - hands.y) * 9 }, paceOf(heist, hands.id), 1 / 30)
      run(1 / 60)
      seconds += 1 / 30
    }
    expect(heist.bags[0].out).toBe(true)
  })
})
