import type { Sheet } from '@kxb/gamepad'
import { t } from '../german'
import type { Tab } from '../scene'
import type { Desk } from './desk'

const VIEWS: readonly Tab[] = ['surface', 'orbit', 'galaxy']
/** Two presses this close together are one, and mean everybody of that kind. */
const TWICE = 330

/** The mouse in both hands: the first stick is where it points, the second pushes the ground along. */
export function padSheet(desk: Desk, over: HTMLElement): Sheet {
  let zooming = 0
  let laying = false
  let last = { at: 0, x: 0, y: 0 }
  const zoom = (way: number) => (down: boolean) => void (zooming = down ? way : 0)
  const press = (x: number, y: number, direct: boolean) => {
    if (desk.painting && !direct) {
      laying = true
      return desk.paint(x, y)
    }
    const now = performance.now()
    const twice = now - last.at < TWICE && Math.hypot(x - last.x, y - last.y) < 24
    last = { at: twice ? 0 : now, x, y }
    desk.tap(x, y, { mouse: true, add: false, twice, direct })
  }
  const lift = (down: boolean) => {
    if (down || !laying) return
    laying = false
    desk.lift()
  }
  return {
    game: 'pity-empire',
    title: 'Pity Empire',
    playing: () => {
      const { ui } = desk.read().view
      // With something in hand the list it came from may stay up; the hand is on the ground all the same.
      return ui.screen === 'war' && (ui.tool !== null || (ui.panel === null && ui.building === null))
    },
    sticks: { move: { says: t('Move the cursor') }, look: { says: t('Look around'), takes: (x, y, dt) => desk.theatre?.eye.push(x * dt, y * dt) } },
    pointing: () => ({
      over,
      moved: (x, y) => (laying ? desk.paint(x, y) : desk.busyHands && desk.hover(x, y)),
      pressed: (x, y, action) => press(x, y, action.id === 'order'),
    }),
    frame: (_pad, dt) => zooming !== 0 && desk.theatre?.eye.zoom(Math.exp(zooming * 1.2 * dt)),
    actions: [
      { says: t('Press what is under the cursor. Twice for all of a kind, held to lay a street'), on: 'a', id: 'press', points: true, does: lift },
      { says: t('Send them there'), on: 'x', id: 'order', points: true },
      {
        says: t('Never mind'), on: 'b', id: 'back',
        does: (down) => {
          if (!down) return
          if (desk.busyHands) desk.take(null)
          else if (desk.read().view.ui.chosen.size > 0) desk.choose([])
        },
      },
      { says: t('Build'), on: 'y', key: 'KeyB' },
      { says: t('Everybody'), on: 'rb', key: 'KeyG' },
      { says: t('Turn the view'), on: 'lb', key: 'KeyE' },
      { says: t('Closer'), on: 'rt', id: 'closer', does: zoom(-1) },
      { says: t('Further away'), on: 'lt', id: 'further', does: zoom(1) },
      {
        says: t('Ground, orbit, galaxy'), on: 'rs', id: 'view',
        does: (down) => {
          const { ui } = desk.read().view
          if (down) desk.visit(ui.planet, VIEWS[(VIEWS.indexOf(ui.tab) + 1) % VIEWS.length])
        },
      },
      { says: t('Hold the war still'), on: 'ls', key: 'Space' },
      { says: t('Menu'), on: 'start', id: 'menu', stops: true, does: (down) => down && desk.set({ panel: 'menu' }) },
    ],
  }
}
