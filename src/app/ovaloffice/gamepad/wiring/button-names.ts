import type { Button } from '@kxb/gamepad'

/** Where each button is on an ordinary gamepad, since a cabinet's have no letters. */
export const BUTTON_NAMES: Record<Button, string> = {
  a: 'A (bottom)', b: 'B (right)', x: 'X (left)', y: 'Y (top)',
  lb: 'LB (left shoulder)', rb: 'RB (right shoulder)', lt: 'LT (left trigger)', rt: 'RT (right trigger)',
  back: 'View (shows the controls)', start: 'Menu / Start', ls: 'L3 (left stick, pressed)', rs: 'R3 (right stick, pressed)',
  up: 'Arrow up', down: 'Arrow down', left: 'Arrow left', right: 'Arrow right',
}
