import type { PadState, Sheet } from '@kxb/gamepad'
import { t } from '../german'
import { becomeStick, steerWith, turn, type Hands } from './hands'

/** Pixels of mouse a second with the second stick all the way over. It starts slowly, because that is where the aiming is. */
const FAST = 1350

/**
 * Two sticks are a pair of legs and a pair of eyes, with a little help in the
 * aiming and none in the shooting. One stick has to do what one thumb does on
 * glass, and gets the same help: see ./thumbs.
 */
function sticks(hands: Hands, { move, look, single }: PadState, dt: number, before: { on: boolean }): void {
  const on = move.x !== 0 || move.y !== 0 || look.x !== 0 || look.y !== 0
  // A pad lying on the desk leaves the keyboard alone.
  if (!on && !before.on) return
  before.on = on
  becomeStick(hands, single)
  if (single) return steerWith(hands, move.x, move.y)
  hands.ahead = -move.y
  hands.aside = move.x
  const push = Math.hypot(look.x, look.y)
  hands.turning = look.x
  turn(hands, look.x * push * FAST * hands.ease * dt, look.y * push * FAST * 0.6 * hands.ease * dt)
}

export const padSheet = (hands: Hands, pause: () => void): Sheet => {
  const before = { on: false }
  return {
    game: 'pity-shooter',
    title: 'Pity Shooter',
    sticks: { move: { says: t('Run'), takes: () => {} }, look: { says: t('Look'), takes: () => {} } },
    frame: (pad, dt) => sticks(hands, pad, dt, before),
    actions: [
      { says: t('Shoot'), on: 'rt', id: 'fire', does: (down) => void (hands.fire = down) },
      { says: t('Jump'), on: 'a', key: 'Space' },
      { says: t('Look closer'), on: 'lt', key: 'ShiftLeft' },
      { says: t('The other gun'), on: 'y', key: 'KeyQ' },
      { says: t('Scores'), on: 'x', key: 'Tab' },
      { says: t('Pause'), on: 'start', id: 'pause', stops: true, does: (down) => down && pause() },
    ],
  }
}
