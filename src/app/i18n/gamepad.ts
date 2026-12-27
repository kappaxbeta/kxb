import type { Locale } from '@/domain/i18n/locale'

/**
 * The words round a game's controls. What each control does is the game's to
 * say, in whatever language the game is in; these are the ones every game shares.
 */
export interface GamepadDict {
  /** The tab on the edge of the page, and the heading of what it opens. */
  controls: string
  does: string
  keyboard: string
  gamepad: string
  /** With nothing plugged in. A browser says nothing about a pad until it is touched. */
  plugIn: string
  /** With something plugged in: how to find a button, and how to move one. */
  how: string
  howOnStick: string
  press: string
  /** `{does}` is what the game calls it. */
  change: string
  taken: string
  menus: string
  choose: string
  pressIt: string
  back: string
  /** Holds the game and goes to its sound, map and other buttons. */
  onScreen: string
  thisList: string
  stick: string
  leftStick: string
  rightStick: string
  kinds: { xbox: string; playstation: string; nintendo: string; joystick: string }
  /** The two pictures there are, and what choosing between them is called. */
  drawnAs: string
  looks: { arcade: string; controller: string }
  reset: string
  close: string
}

const EN: GamepadDict = {
  controls: 'Controls',
  does: 'Does',
  keyboard: 'Keyboard',
  gamepad: 'Gamepad',
  plugIn: 'Plug in a gamepad or a joystick and press any button on it.',
  how: 'Press a button on the pad to see what it does. Choose one in the list to move it.',
  howOnStick: 'Press a button on the joystick to see what it does. Choose one in the list to move it.',
  press: 'Press a button',
  change: 'Change the button for: {does}',
  taken: 'Nothing',
  menus: 'In menus',
  choose: 'Choose',
  pressIt: 'Press',
  back: 'Back',
  onScreen: 'Hold the game, and go to the buttons on the screen',
  thisList: 'This list',
  stick: 'Stick',
  leftStick: 'Left stick',
  rightStick: 'Right stick',
  kinds: { xbox: 'Gamepad connected', playstation: 'PlayStation pad connected', nintendo: 'Nintendo pad connected', joystick: 'Joystick connected' },
  drawnAs: 'Drawn as',
  looks: { arcade: 'Arcade stick', controller: 'Controller' },
  reset: 'Put them back',
  close: 'Close',
}

const DE: GamepadDict = {
  controls: 'Steuerung',
  does: 'Aktion',
  keyboard: 'Tastatur',
  gamepad: 'Gamepad',
  plugIn: 'Schließe ein Gamepad oder einen Joystick an und drücke eine beliebige Taste darauf.',
  how: 'Drücke eine Taste am Gamepad und du siehst, was sie tut. Wähle eine in der Liste, um sie zu verlegen.',
  howOnStick: 'Drücke eine Taste am Joystick und du siehst, was sie tut. Wähle eine in der Liste, um sie zu verlegen.',
  press: 'Taste drücken',
  change: 'Taste ändern für: {does}',
  taken: 'Keine',
  menus: 'In Menüs',
  choose: 'Auswählen',
  pressIt: 'Drücken',
  back: 'Zurück',
  onScreen: 'Spiel anhalten und zu den Knöpfen auf dem Bildschirm',
  thisList: 'Diese Liste',
  stick: 'Stick',
  leftStick: 'Linker Stick',
  rightStick: 'Rechter Stick',
  kinds: { xbox: 'Gamepad verbunden', playstation: 'PlayStation-Pad verbunden', nintendo: 'Nintendo-Pad verbunden', joystick: 'Joystick verbunden' },
  drawnAs: 'Gezeichnet als',
  looks: { arcade: 'Arcade-Stick', controller: 'Controller' },
  reset: 'Zurücksetzen',
  close: 'Schließen',
}

const BG: GamepadDict = {
  controls: 'Управление',
  does: 'Действие',
  keyboard: 'Клавиатура',
  gamepad: 'Геймпад',
  plugIn: 'Включи геймпад или джойстик и натисни някой бутон на него.',
  how: 'Натисни бутон на геймпада, за да видиш какво прави. Избери ред от списъка, за да го преместиш.',
  howOnStick: 'Натисни бутон на джойстика, за да видиш какво прави. Избери ред от списъка, за да го преместиш.',
  press: 'Натисни бутон',
  change: 'Смени бутона за: {does}',
  taken: 'Няма',
  menus: 'В менютата',
  choose: 'Избор',
  pressIt: 'Натискане',
  back: 'Назад',
  onScreen: 'Спри играта и иди при бутоните на екрана',
  thisList: 'Този списък',
  stick: 'Стик',
  leftStick: 'Ляв стик',
  rightStick: 'Десен стик',
  kinds: { xbox: 'Свързан е геймпад', playstation: 'Свързан е геймпад PlayStation', nintendo: 'Свързан е геймпад Nintendo', joystick: 'Свързан е джойстик' },
  drawnAs: 'Нарисувано като',
  looks: { arcade: 'Аркаден джойстик', controller: 'Контролер' },
  reset: 'Върни ги',
  close: 'Затвори',
}

const DICTS: Record<Locale, GamepadDict> = { en: EN, de: DE, bg: BG }
export const gamepadDict = (locale: Locale): GamepadDict => DICTS[locale]
