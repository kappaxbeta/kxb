import type { Button, Kind } from './buttons'
import { wireOf } from './wiring'

/** What is printed on each button. A joystick has only numbers, and starts at one. */
const XBOX: Record<Button, string> = {
  a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', back: 'View', start: 'Menu',
  ls: 'L3', rs: 'R3', up: '▲', down: '▼', left: '◀', right: '▶',
}
const NAMES: Record<Exclude<Kind, 'joystick'>, Record<Button, string>> = {
  xbox: XBOX,
  playstation: { ...XBOX, a: '✕', b: '○', x: '□', y: '△', lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', back: 'Share', start: 'Options' },
  // The browser numbers by place and Nintendo letters the other way round.
  nintendo: { ...XBOX, a: 'B', b: 'A', x: 'Y', y: 'X', lb: 'L', rb: 'R', lt: 'ZL', rt: 'ZR', back: '−', start: '+' },
}

export function nameOf(button: Button, kind: Kind): string {
  if (kind !== 'joystick') return NAMES[kind][button]
  const way = button === 'up' || button === 'down' || button === 'left' || button === 'right'
  return way ? XBOX[button] : String(wireOf(button) + 1)
}

const CAPS: Record<string, string> = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc', Slash: '/', Comma: ',', Period: '.', Minus: '−', Equal: '+', BracketLeft: '[', BracketRight: ']' }
/** What is printed on a key, from its code. */
export const capOf = (code: string): string => CAPS[code] ?? code.replace(/^(Key|Digit|Numpad)/, '').replace(/(Left|Right)$/, '')
