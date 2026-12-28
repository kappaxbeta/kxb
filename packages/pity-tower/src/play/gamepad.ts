import type { Sheet } from '@kxb/gamepad'
import { t } from '../german'
import { TOWER_KINDS } from '../sim'
import type { Desk } from './desk'

/** A cursor on the first stick and the view on the second. A finger that never leaves the glass, more or less. */
export function padSheet(desk: Desk, over: HTMLElement): Sheet {
  const at = { x: 0, y: 0 }
  let zooming = 0
  const zoom = (way: number) => (down: boolean) => void (zooming = down ? way : 0)
  /** Whoever builds goes through the towers. Whoever sends has two gates to go through. */
  const along = (by: 1 | -1) => (down: boolean) => {
    if (!down) return
    const { tool, gate } = desk.read()
    if (desk.side === 1) return desk.toGate(gate === 0 ? 1 : 0)
    if (desk.side !== 0) return
    const from = tool ? TOWER_KINDS.indexOf(tool) : by > 0 ? -1 : 0
    desk.take(TOWER_KINDS[(from + by + TOWER_KINDS.length) % TOWER_KINDS.length])
    desk.hover(at.x, at.y)
  }
  return {
    game: 'pity-tower',
    title: 'Pity Tower',
    playing: () => {
      const { screen, window: open, view } = desk.read()
      return screen === 'night' && open === null && view?.winner === null
    },
    sticks: { move: { says: t('Move the cursor') }, look: { says: t('Look around'), takes: (x, y, dt) => desk.theatre?.eye.push(x * 1.2 * dt, y * 1.2 * dt) } },
    pointing: () => ({
      over,
      moved: (x, y) => {
        Object.assign(at, { x, y })
        if (desk.holding) desk.hover(x, y)
      },
      pressed: (x, y) => (desk.holding ? desk.drop(x, y) : desk.tap(x, y, false)),
    }),
    frame: (_pad, dt) => zooming !== 0 && desk.theatre?.eye.zoom(Math.exp(zooming * 1.1 * dt)),
    actions: [
      { says: t('Put it there, or press what is under the cursor'), on: 'a', id: 'press', points: true },
      {
        says: t('Never mind'), on: 'b', id: 'back',
        does: (down) => {
          if (!down) return
          if (desk.holding) desk.take(null)
          else if (desk.read().view?.chosen) desk.choose(null)
        },
      },
      { says: t('Next tower, or the other gate'), on: 'rb', id: 'next', does: along(1) },
      { says: t('Tower before'), on: 'lb', id: 'before', does: along(-1) },
      { says: t('Upgrade this tower'), on: 'x', key: 'KeyU' },
      { says: t('Sell this tower'), on: 'ls', key: 'KeyX' },
      { says: t('Rewind, or glitch'), on: 'y', key: 'KeyR' },
      { says: t('Closer'), on: 'rt', id: 'closer', does: zoom(-1) },
      { says: t('Further away'), on: 'lt', id: 'further', does: zoom(1) },
      { says: t('Hold the night still'), on: 'rs', key: 'Space' },
      { says: t('Menu'), on: 'start', id: 'menu', stops: true, does: (down) => down && desk.openWindow('menu') },
    ],
  }
}
