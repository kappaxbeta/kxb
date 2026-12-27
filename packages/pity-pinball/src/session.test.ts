import { describe, expect, test } from 'bun:test'
import { haunt, newGhost } from './demo'
import { drainCues, newSession, setFlipper, tick, type Session } from './session'

/**
 * The rules, end to end, played by the attract-mode ghost: a whole game
 * runs to GAME OVER, the machine's pity climbs one step per lost ball, and
 * the extra ball arrives exactly once. Deterministic - the ghost and the
 * physics have no randomness in them - so the same game every run.
 */

function play(session: Session, seconds: number): void {
  const ghost = newGhost()
  for (let time = 0; time < seconds && session.phase !== 'over'; time += 1 / 60) {
    haunt(session, ghost, 1 / 60)
    tick(session, 1 / 60)
    drainCues(session)
  }
}

describe('a game', () => {
  test('runs to the end, with the extra ball given once', () => {
    const session = newSession()
    play(session, 1800)
    expect(session.phase).toBe('over')
    expect(session.extraGiven).toBe(true)
    expect(session.balls).toBe(4)
    expect(session.pity).toBe(4)
    expect(session.score).toBeGreaterThan(0)
  })

  test('the machine gets kinder as it goes', () => {
    const session = newSession()
    expect(session.world.mercy).toBe(false)
    expect(session.world.kickbacks).toEqual([false, false])
    play(session, 1800)
    // Pity two and up: the post is up and the flippers are longer.
    expect(session.world.mercy).toBe(true)
    expect(session.world.flippers[0].scale).toBeGreaterThan(1)
  })

  test('a flip slides the lit top lanes', () => {
    const session = newSession()
    session.lanes = [true, false, false]
    setFlipper(session, 'right', true)
    expect(session.lanes).toEqual([false, true, false])
    setFlipper(session, 'right', false)
    setFlipper(session, 'left', true)
    expect(session.lanes).toEqual([true, false, false])
  })
})
