import type { Sheet } from '@kxb/gamepad'
import { t } from './german'
import type { Session } from './session'

/**
 * The first stick turns and sets the power in steps, the way the arrows do. The
 * second one turns as slowly as it is pushed, for the last degree, and tilts.
 */
export const padSheet = (session: Session): Sheet => ({
  game: 'pity-golf',
  title: 'Pity Golf',
  sticks: {
    move: { says: t('Turn, and set the power'), keys: 'arrows', ways: 4 },
    look: { says: t('Fine aim, and tilt the view'), takes: (x, y, dt) => glance(session, x, y, dt) },
  },
  actions: [
    { says: t('Putt'), on: 'a', key: 'Space' },
    { says: t('Map'), on: 'y', key: 'KeyM' },
  ],
})

function glance(session: Session, x: number, y: number, dt: number): void {
  session.yaw += Math.sign(x) * x * x * 1.1 * dt
  session.pitch = Math.min(1.25, Math.max(0.15, session.pitch + y * 0.8 * dt))
  // The line on the grass is where the last key left it, until it is told.
  if (!session.aim.active) return
  session.aim.dx = Math.cos(session.yaw)
  session.aim.dz = Math.sin(session.yaw)
}
