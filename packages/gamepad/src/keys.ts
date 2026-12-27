import type { Button, Way } from './buttons'
import { fourOf, type Keys } from './sheet'

/**
 * Keys nobody pressed, sent the way a keyboard sends them.
 *
 * Every game here already knows what its keys do, and when they count and when
 * they do not. So a pad does not get a second set of rules: it presses the keys.
 * They repeat while held, like real ones, and always come up again.
 */
const REPEAT_AFTER = 380
const REPEAT_EVERY = 45

const SIGNS: Record<string, string> = { Slash: '/', Comma: ',', Period: '.', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']' }
/** What `event.key` says for a code, on the keyboard the codes are named after. */
export function keyOf(code: string): string {
  if (code === 'Space') return ' '
  if (code in SIGNS) return SIGNS[code]
  if (/^Key[A-Z]$/.test(code)) return code[3].toLowerCase()
  if (/^Digit\d$/.test(code)) return code[5]
  return code.replace(/(Left|Right)$/, (side) => (code.startsWith('Arrow') ? side : ''))
}

function send(type: 'keydown' | 'keyup', code: string, repeat = false): void {
  // From the document and not from whatever has the focus: a game leaves Space alone on a button.
  document.dispatchEvent(new KeyboardEvent(type, { code, key: keyOf(code), repeat, bubbles: true, cancelable: true }))
}

export function tap(code: string): void {
  send('keydown', code)
  send('keyup', code)
}

export class HeldKeys {
  private held = new Set<string>()
  private last: { code: string; next: number } | null = null

  hold(wanted: ReadonlySet<string>, now: number): void {
    for (const code of [...this.held]) {
      if (wanted.has(code)) continue
      this.held.delete(code)
      if (this.last?.code === code) this.last = null
      send('keyup', code)
    }
    for (const code of wanted) {
      if (this.held.has(code)) continue
      this.held.add(code)
      this.last = { code, next: now + REPEAT_AFTER }
      send('keydown', code)
    }
    if (this.last && now >= this.last.next) {
      this.last.next = now + REPEAT_EVERY
      send('keydown', this.last.code, true)
    }
  }

  release(): void {
    this.hold(new Set(), 0)
  }
}

const IN = 0.5
const OUT = 0.35
/** Under this share of the stronger way, the weaker one is only an unsteady thumb. */
const SLANT = 0.42

/** A stick as up, down, left and right. What is already held lets go later than it took hold, so an edge does not chatter. */
export function waysOf(push: Way, before: ReadonlySet<Button>, ways: 4 | 8 = 8): Set<Button> {
  const [x, y] = [Math.abs(push.x), Math.abs(push.y)]
  const across: Button = push.x < 0 ? 'left' : 'right'
  const along: Button = push.y < 0 ? 'up' : 'down'
  const out = new Set<Button>()
  if (Math.hypot(x, y) < (before.size > 0 ? OUT : IN)) return out
  const slant = ways === 4 ? 1 : SLANT
  if (x >= y * slant && x > 0) out.add(across)
  if (y > x * slant) out.add(along)
  return out
}

const PLACE: Partial<Record<Button, number>> = { up: 0, down: 1, left: 2, right: 3 }
export function codesOf(ways: Iterable<Button>, keys: Keys): string[] {
  const four = fourOf(keys)
  return [...ways].flatMap((way) => four[PLACE[way] ?? -1] || [])
}
