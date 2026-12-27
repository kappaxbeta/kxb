import { downhill, ledgeOf, type Ladder } from './tower'
import { noButtons, type Buttons } from './runner'
import type { Session } from './session'

/**
 * A climber that plays by itself: the cover's demo, and the tests' proof that
 * every tower can be climbed.
 *
 * Not clever, and it does not need to be. It walks to the nearest ladder up,
 * climbs it, and on the ledge walks to the crown. A ring rolling at it on its
 * own girder is jumped when it is about two units off - which is the moment a
 * person learns to wait for too - and a ring rolling the same way it is
 * walking, from behind, is jumped when it gets close. It does not watch the
 * ladders above it, so behind the cover it sometimes loses, and the king's
 * pity is on show.
 */

function nearestUp(session: Session): Ladder | null {
  const { runner, tower } = session
  let best: Ladder | null = null
  for (const ladder of tower.ladders) {
    if (ladder.from !== runner.girder) continue
    if (!best || Math.abs(ladder.x - runner.x) < Math.abs(best.x - runner.x)) best = ladder
  }
  return best
}

export function autopilot(session: Session): Buttons {
  const buttons = noButtons()
  const { runner, tower } = session
  if (runner.state === 'climb') {
    buttons.up = true
    return buttons
  }
  if (runner.state !== 'ground') return buttons

  const ledge = ledgeOf(tower)
  const target = runner.girder === ledge.index ? tower.crown.x : nearestUp(session)?.x
  if (target == null) return buttons
  const dx = target - runner.x
  if (Math.abs(dx) < 0.12 && runner.girder !== ledge.index) {
    buttons.up = true
  } else if (dx > 0) {
    buttons.right = true
  } else {
    buttons.left = true
  }

  const heading = buttons.right ? 1 : buttons.left ? -1 : 0
  for (const ring of session.rings) {
    if (ring.state !== 'roll' || ring.girder !== runner.girder) continue
    const rolling = downhill(tower.girders[ring.girder])
    const ahead = (ring.x - runner.x) * (heading || -rolling)
    const towardMe = Math.sign(runner.x - ring.x) === rolling
    if (!towardMe) continue
    const meeting = heading !== 0 && rolling === -heading
    if ((meeting && ahead > 0 && ahead < 2.1) || (!meeting && Math.abs(ring.x - runner.x) < 1.1)) {
      buttons.jump = true
      buttons.up = false
      break
    }
  }
  return buttons
}
