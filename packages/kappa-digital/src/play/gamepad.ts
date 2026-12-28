import type { Sheet } from '@kxb/gamepad'
import { t } from '../german'
import type { Desk } from './desk'

const walk = (desk: Desk) => (x: number, y: number) => {
  desk.want.x = x
  desk.want.z = y
}

/** In the village. The four little arrows open what is asked for most. */
const villageSheet = (desk: Desk): Sheet => ({
  game: 'kappa-digital',
  title: 'Kappa Digital',
  playing: () => {
    const { screen, panel, letter, bout, held } = desk.read()
    return screen === 'village' && panel === null && letter === null && bout === null && held === null
  },
  sticks: { move: { says: t('Walk'), takes: walk(desk) } },
  arrows: false,
  actions: [
    { says: t('Do the first thing offered'), on: 'a', key: 'KeyE' },
    { says: t('Do the second'), on: 'x', key: 'KeyF' },
    { says: t('Jump'), on: 'b', key: 'Space' },
    { says: t('Spin'), on: 'y', key: 'KeyR' },
    { says: t('Sit'), on: 'lb', key: 'KeyZ' },
    { says: t('Dance'), on: 'rb', key: 'KeyC' },
    { says: t('Lie down'), on: 'lt', key: 'KeyX' },
    { says: t('Pockets'), on: 'up', key: 'KeyI' },
    { says: t('Workshop'), on: 'down', key: 'KeyB' },
    { says: t('Letters'), on: 'left', key: 'KeyL' },
    { says: t('Friends'), on: 'right', key: 'KeyO' },
  ],
})

/** With a shape in hand every button is about the shape. */
const workshopSheet = (desk: Desk): Sheet => ({
  game: 'kappa-digital-workshop',
  title: t('Kappa Digital, building'),
  playing: () => desk.read().held !== null,
  sticks: { move: { says: t('Move the shape'), takes: walk(desk) } },
  actions: [
    { says: t('Put it down'), on: 'a', key: 'Enter' },
    { says: t('Turn it'), on: 'x', key: 'KeyR' },
    { says: t('Join it to what it touches'), on: 'b', key: 'KeyG' },
    { says: t('Copy it'), on: 'y', key: 'KeyC' },
    { says: t('Raise it'), on: 'rb', key: 'KeyE' },
    { says: t('Lower it'), on: 'lb', key: 'KeyQ' },
    { says: t('Bigger'), on: 'rt', key: 'Equal' },
    { says: t('Smaller'), on: 'lt', key: 'Minus' },
    { says: t('Throw it away'), on: 'ls', key: 'Backspace' },
  ],
})

export const padSheets = (desk: Desk): { village: Sheet; workshop: Sheet } => ({ village: villageSheet(desk), workshop: workshopSheet(desk) })
