import type { Sheet } from '@kxb/gamepad'
import { t } from './german'

/** Aiming is on buttons as well as the second stick, because a joystick has no second stick. */
export const padSheet = (): Sheet => ({
  game: 'pity-bowling-2d',
  title: 'Pity Bowling 2D',
  sticks: { move: { says: t('Step along the line'), keys: 'arrows' }, look: { says: t('Aim'), keys: ['', '', 'KeyA', 'KeyD'], ways: 4 } },
  actions: [
    { says: t('Hold for power, let go to bowl'), on: 'a', key: 'Space' },
    { says: t('Aim left'), on: 'x', key: 'KeyA' },
    { says: t('Aim right'), on: 'b', key: 'KeyD' },
    { says: t('Spin left'), on: 'lb', key: 'KeyQ' },
    { says: t('Spin right'), on: 'rb', key: 'KeyE' },
  ],
})
