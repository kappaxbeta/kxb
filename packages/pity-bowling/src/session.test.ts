import { describe, expect, test } from 'bun:test'
import { BALL_RADIUS } from './lane'
import { bowl, newSession, tick, type Session } from './session'

const GUTTER = { x: 0.45, y: BALL_RADIUS, z: 0.3, vx: 0.25, vy: 0, vz: -8, spin: 0 }
const POCKET = { x: 0.2875, y: BALL_RADIUS, z: 0.3, vx: 0, vy: 0, vz: -8.5, spin: -0.35 }

/** Run frames until the game is waiting for a ball again (or over). */
function settle(session: Session): void {
  for (let frame = 0; frame < 60 * 30; frame += 1) {
    tick(session, 1 / 60)
    if (session.game.phase === 'ready' || session.game.phase === 'over') return
  }
  throw new Error(`stuck in ${session.game.phase}`)
}

describe('a session', () => {
  test('a gutter ball scores nothing and puts the bumpers up for one ball', () => {
    const session = newSession()
    bowl(session, GUTTER)
    settle(session)
    expect(session.game.rolls).toEqual([0])
    expect(session.game.pity).toBe(true)
    expect(session.game.message?.tone).toBe('pity')

    // The same throw again, with the bumpers up, stays on the lane.
    bowl(session, GUTTER)
    expect(session.world.bumpers).toBe(true)
    settle(session)
    expect(session.game.rolls[1]).toBeGreaterThan(0)
    expect(session.game.pityTaken).toBe(1)
    expect(session.game.pity).toBe(false)
  })

  test('the cover demo ball strikes', () => {
    const session = newSession()
    bowl(session, POCKET)
    settle(session)
    expect(session.game.rolls).toEqual([10])
    expect(session.game.message?.text).toBe('STRIKE')
  })

  test('twenty gutters is a whole game, and the sheet knows how much help it had', () => {
    const session = newSession()
    for (let ball = 0; ball < 20; ball += 1) {
      bowl(session, session.game.pity ? { ...GUTTER, x: 0, vx: 0, vz: -0.4 } : GUTTER)
      settle(session)
    }
    expect(session.game.phase).toBe('over')
    expect(session.game.message?.tone).toBe('final')
  })

  test('a ball dropped behind the foul line is handed back, not scored', () => {
    const session = newSession()
    bowl(session, { x: 0, y: 0.9, z: 0.8, vx: 0, vy: 0, vz: 0, spin: 0 })
    settle(session)
    expect(session.game.rolls).toEqual([])
    expect(session.game.phase).toBe('ready')
  })
})
