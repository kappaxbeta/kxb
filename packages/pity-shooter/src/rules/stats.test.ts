import { describe, expect, test } from 'bun:test'
import { openSession, play, tick } from '../net'
import { seeded } from '../world'
import { accuracy, addMatch, awardsFor, favourite, newCareer, newTally, readCareer } from './index'
import { countDeath, countKill } from './stats'

describe('match stats', () => {
  test('add up across a whole match: kills are deaths, and nobody hits more than they fire', () => {
    const session = openSession({
      seed: 61,
      random: seeded(8),
      settings: { seats: 8, skill: 'mean', time: 600, target: 12 },
    })
    play(session)
    for (let t = 0; t < 600 && session.match.phase !== 'over'; t += 1 / 30) tick(session, 1 / 30)
    const all = [...session.match.fighters.values()]
    const sum = (read: (one: (typeof all)[number]) => number) => all.reduce((total, one) => total + read(one), 0)
    const suicides = sum((one) => one.tally.deaths) - sum((one) => one.tally.kills)
    expect(suicides).toBeGreaterThanOrEqual(0)
    expect(suicides).toBeLessThan(4)
    for (const { tally, score, deaths } of all) {
      expect(tally.kills).toBe(score)
      expect(tally.deaths).toBe(deaths)
      expect(tally.hits).toBeLessThanOrEqual(tally.shots)
      expect(Object.values(tally.by).reduce((a, b) => a + b, 0)).toBe(tally.kills)
      expect(tally.bestStreak).toBeLessThanOrEqual(tally.kills)
    }
  })

  test('a streak ends when you do, and the best one is kept', () => {
    const tally = newTally()
    countKill(tally, 'rail', 40)
    countKill(tally, 'rail', 12)
    countDeath(tally, 1)
    countKill(tally, 'blaster', 5)
    expect(tally).toMatchObject({ kills: 3, deaths: 1, streak: 1, bestStreak: 2, longest: 40 })
    expect(favourite(tally.by)).toBe('rail')
  })

  test('never having fired is not perfect aim', () => {
    expect(accuracy(newTally())).toBe(0)
  })
})

describe('a career', () => {
  const good = { ...newTally(), kills: 15, deaths: 4, shots: 100, hits: 40, bestStreak: 6, longest: 51 }
  const bad = { ...newTally(), kills: 2, deaths: 15, shots: 60, hits: 5, bestStreak: 1, longest: 70 }

  test('sums the sums and keeps the bests', () => {
    const career = addMatch(addMatch(newCareer(), good, true), bad, false)
    expect(career).toMatchObject({
      matches: 2,
      wins: 1,
      kills: 17,
      deaths: 19,
      shots: 160,
      hits: 45,
      bestStreak: 6,
      longest: 70,
      mostKills: 15,
    })
  })

  test('survives being stored, and survives whatever else might be stored there', () => {
    const career = addMatch(newCareer(), good, true)
    expect(readCareer(JSON.parse(JSON.stringify(career)))).toEqual(career)
    for (const junk of [null, 'x', 7, [], { kills: 'many', by: 3 }, { wins: -4, by: { rail: NaN } }]) {
      expect(readCareer(junk)).toEqual(newCareer())
    }
  })
})

test('awards go round: one each, and only for something', () => {
  const awards = awardsFor([
    { id: 'a', tally: { ...newTally(), bestStreak: 7, longest: 90, heads: 9 } },
    { id: 'b', tally: { ...newTally(), longest: 60, mostPity: 5 } },
    { id: 'c', tally: newTally() },
  ])
  expect(awards.map((award) => award.id)).toEqual(['a', 'b'])
  expect(awardsFor([{ id: 'c', tally: newTally() }])).toEqual([])
})
