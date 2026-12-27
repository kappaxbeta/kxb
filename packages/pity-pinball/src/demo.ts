import { tip } from './flipper'
import { inLane } from './physics'
import { restart, setFlipper, setPlunger, type Session } from './session'

/**
 * The attract mode: a player who is not there, keeping the table busy behind
 * the cover.
 *
 * Deliberately a decent player and not a perfect one. It taps - never holds -
 * a flipper when the ball is falling onto it, so it misses some, drains some,
 * and the machine gets to feel sorry on the cover too: the mercy post rising
 * in the attract loop is the best advert the joke has.
 */

export type Ghost = { pull: number; taps: [number, number] }

export function newGhost(): Ghost {
  return { pull: 0, taps: [0, 0] }
}

export function haunt(session: Session, ghost: Ghost, dt: number): void {
  if (session.phase === 'over') {
    if (session.phaseTime > 2.5) restart(session)
    return
  }

  const world = session.world
  if (session.phase === 'plunge' && inLane(world) && session.autoLaunch == null) {
    ghost.pull += dt
    setPlunger(session, ghost.pull > 0.4 && ghost.pull < 1.3)
    if (ghost.pull > 1.4) ghost.pull = 0
  } else {
    ghost.pull = 0
  }

  const ball = world.ball
  for (const [index, flipper] of world.flippers.entries()) {
    const side = flipper.spec.side
    ghost.taps[index] = Math.max(0, ghost.taps[index] - dt)
    const end = tip(flipper)
    const middle = (flipper.spec.pivot.x + end.x) / 2
    const near = Math.abs(ball.x - middle) < 1.25 && ball.y < flipper.spec.pivot.y + 1.2 && ball.y > 0.9
    // A little reaction time, varied by the clock, so the ghost misses now and then.
    const alert = Math.sin(session.time * 3.1 + index) > -0.75
    if (near && ball.vy < -0.5 && alert && ghost.taps[index] === 0) ghost.taps[index] = 0.32
    setFlipper(session, side, ghost.taps[index] > 0.14)
  }
}
