import { describe, expect, test } from 'bun:test'
import { mine, openSession, play, tick, type Session } from '../net'
import { RIM, seeded } from '../world'
import { drainCues, hurt, newMatch, join, begin, noteDeath, ranked, step, type Cue } from './index'
import { growIsland } from '../world'

/** Whole matches, played by bots, as fast as the machine will go. */
function run(session: Session, seconds: number, each: (cues: Cue[]) => void = () => {}): void {
  for (let t = 0; t < seconds && session.match.phase !== 'over'; t += 1 / 30) each(tick(session, 1 / 30))
}

const solo = (seed: number, more: Partial<Parameters<typeof openSession>[0]> = {}) =>
  openSession({ seed, random: seeded(seed + 5), ...more })

describe('a match against bots', () => {
  test('fills the empty seats and starts when you press play', () => {
    const session = solo(11)
    expect(session.match.fighters.size).toBe(6)
    play(session)
    tick(session, 1 / 60)
    expect(session.match.phase).toBe('play')
    expect(session.match.fighters.size).toBe(6)
    expect(mine(session)?.alive).toBe(true)
  })

  test('is a fight: on every kind of island bots move, shoot, hit and pick things up', () => {
    for (const seed of [11, 12, 13, 14, 15, 16, 17, 18]) {
      const session = solo(seed)
      play(session)
      let shots = 0
      let took = 0
      const from = [...session.match.fighters.values()].map((one) => ({ x: one.body.x, z: one.body.z }))
      run(session, 45, (cues) => {
        for (const cue of cues) {
          if (cue.type === 'shot') shots += 1
          if (cue.type === 'took') took += 1
        }
      })
      const { land, code } = session.match.island
      const label = `${code} ${land}`
      const kills = [...session.match.fighters.values()].reduce((sum, one) => sum + one.score, 0)
      expect(shots, label).toBeGreaterThan(40)
      expect(took, label).toBeGreaterThan(4)
      expect(kills, label).toBeGreaterThan(2)
      const moved = [...session.match.fighters.values()].filter(
        (one, index) => Math.hypot(one.body.x - from[index].x, one.body.z - from[index].z) > 5,
      )
      expect(moved.length, label).toBeGreaterThan(2)
    }
  })

  test('nobody is ever under the ground or outside the field', () => {
    for (const seed of [21, 22, 23, 24]) {
      const session = solo(seed)
      play(session)
      run(session, 40, () => {
        for (const { body } of session.match.fighters.values()) {
          expect(Number.isFinite(body.x + body.y + body.z)).toBe(true)
          expect(Math.hypot(body.x, body.z)).toBeLessThan(RIM + 0.5)
          expect(body.y).toBeGreaterThan(session.match.island.ground.low - 6)
        }
      })
    }
  })

  test('ends at the target, with whoever got there as the winner', () => {
    const session = solo(31, { settings: { seats: 8, skill: 'mean', time: 600, target: 10 } })
    play(session)
    let ended: Cue | undefined
    run(session, 600, (cues) => (ended ??= cues.find((cue) => cue.type === 'over')))
    expect(session.match.phase).toBe('over')
    const [first] = ranked(session.match)
    expect(first.score).toBe(10)
    expect(ended).toMatchObject({ type: 'over', winner: first.id })
  })

  test('ends on the clock too, and can be played again', () => {
    const session = solo(41, { settings: { seats: 4, skill: 'soft', time: 30, target: 99 } })
    play(session)
    run(session, 40)
    expect(session.match.phase).toBe('over')
    play(session)
    tick(session, 1 / 60)
    expect(session.match.phase).toBe('play')
    expect([...session.match.fighters.values()].every((one) => one.score === 0)).toBe(true)
  })

  test('a meaner bot is a better one', () => {
    const accuracyAt = (skill: 'soft' | 'mean') => {
      let shots = 0
      let hits = 0
      for (const seed of [51, 52, 53, 54]) {
        const session = solo(seed, { settings: { seats: 6, skill, time: 600, target: 99 } })
        play(session)
        run(session, 40)
        for (const one of session.match.fighters.values()) {
          shots += one.tally.shots
          hits += one.tally.hits
        }
      }
      return hits / shots
    }
    expect(accuracyAt('mean')).toBeGreaterThan(accuracyAt('soft') * 1.3)
  })
})

describe('pity', () => {
  const arena = () => {
    const match = newMatch(growIsland(7), undefined, seeded(3))
    const you = join(match, 'you', 'YOU', 'self')
    const them = join(match, 'them', 'THEM', 'self')
    begin(match)
    step(match, 1 / 60)
    return { match, you, them }
  }
  const die = (match: ReturnType<typeof newMatch>, who: string, by: string) => {
    match.fighters.get(who)!.safeUntil = 0
    hurt(match, who, by, 999, false, 'rail')
    for (let t = 0; t < 3; t += 1 / 30) step(match, 1 / 30)
  }

  test('grows with every death, and one kill ends it', () => {
    const { match, you, them } = arena()
    die(match, 'you', 'them')
    expect(you).toMatchObject({ alive: true, shield: 0, pity: 1 })
    die(match, 'you', 'them')
    expect(you.shield).toBe(25)
    die(match, 'you', 'them')
    expect(you.shield).toBe(50)
    expect(you.until.haste).toBeGreaterThan(match.now)
    die(match, 'you', 'them')
    expect(you.special).toBe('rail')
    die(match, 'you', 'them')
    expect(you.until.overdrive).toBeGreaterThan(match.now)
    die(match, 'them', 'you')
    expect(you.pity).toBe(0)
    expect(them.score).toBe(5)
    expect(you.score).toBe(1)
  })

  test('the same death told twice is one death', () => {
    const { match, you, them } = arena()
    noteDeath(match, 'you', 'them', 'rail', false, 1, false)
    noteDeath(match, 'you', 'them', 'rail', false, 1, false)
    expect(you.deaths).toBe(1)
    expect(them.score).toBe(1)
    expect(drainCues(match).filter((cue) => cue.type === 'died')).toHaveLength(1)
  })
})
