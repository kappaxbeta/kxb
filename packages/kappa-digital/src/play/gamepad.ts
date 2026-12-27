import type { Sheet } from '@kxb/gamepad'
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
  sticks: { move: { says: 'Walk', takes: walk(desk) } },
  arrows: false,
  actions: [
    { says: 'Do the first thing offered', on: 'a', key: 'KeyE' },
    { says: 'Do the second', on: 'x', key: 'KeyF' },
    { says: 'Jump', on: 'b', key: 'Space' },
    { says: 'Spin', on: 'y', key: 'KeyR' },
    { says: 'Sit', on: 'lb', key: 'KeyZ' },
    { says: 'Dance', on: 'rb', key: 'KeyC' },
    { says: 'Lie down', on: 'lt', key: 'KeyX' },
    { says: 'Pockets', on: 'up', key: 'KeyI' },
    { says: 'Workshop', on: 'down', key: 'KeyB' },
    { says: 'Letters', on: 'left', key: 'KeyL' },
    { says: 'Friends', on: 'right', key: 'KeyO' },
  ],
})

/** With a shape in hand every button is about the shape. */
const workshopSheet = (desk: Desk): Sheet => ({
  game: 'kappa-digital-workshop',
  title: 'Kappa Digital, building',
  playing: () => desk.read().held !== null,
  sticks: { move: { says: 'Move the shape', takes: walk(desk) } },
  actions: [
    { says: 'Put it down', on: 'a', key: 'Enter' },
    { says: 'Turn it', on: 'x', key: 'KeyR' },
    { says: 'Join it to what it touches', on: 'b', key: 'KeyG' },
    { says: 'Copy it', on: 'y', key: 'KeyC' },
    { says: 'Raise it', on: 'rb', key: 'KeyE' },
    { says: 'Lower it', on: 'lb', key: 'KeyQ' },
    { says: 'Bigger', on: 'rt', key: 'Equal' },
    { says: 'Smaller', on: 'lt', key: 'Minus' },
    { says: 'Throw it away', on: 'ls', key: 'Backspace' },
  ],
})

export const padSheets = (desk: Desk): { village: Sheet; workshop: Sheet } => ({ village: villageSheet(desk), workshop: workshopSheet(desk) })
