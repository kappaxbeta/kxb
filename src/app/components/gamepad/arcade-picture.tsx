import { nameOf, type Button, type Kind } from '@kxb/gamepad'

/**
 * Where everything is, on an arcade stick: a ball on a lever and two rows of
 * round buttons.
 *
 * A stick the browser knows, because it calls itself a gamepad, has its eight in
 * the places the arcade makers agreed on. One it does not know has numbers and
 * whatever wiring it came with, so there they are drawn in the order they count;
 * pressing one lights up the right number wherever it is on the box.
 */
const KNOWN: readonly Button[] = ['x', 'y', 'rb', 'lb', 'a', 'b', 'rt', 'lt']
const COUNTED: readonly Button[] = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt']
/** Under four fingers, which are not all as long as each other. */
const PLACES = [[150, 98], [189, 82], [229, 82], [269, 90], [146, 143], [185, 127], [225, 127], [265, 135]] as const
const SMALL: readonly [Button, number][] = [['back', 196], ['start', 222], ['ls', 248], ['rs', 274]]
const WAYS = { up: [70, 62, 0], right: [114, 106, 90], down: [70, 150, 180], left: [26, 106, 270] } as const

export function ArcadePicture({ kind, lit, used }: { kind: Kind; lit: ReadonlySet<Button>; used: ReadonlySet<Button> }) {
  const lean = (one: 'left' | 'up', other: 'right' | 'down') => (lit.has(other) ? 9 : 0) - (lit.has(one) ? 9 : 0)
  const at = { x: 70 + lean('left', 'right'), y: 106 + lean('up', 'down') }
  const spot = (button: Button) => ({ className: 'pad-spot', 'data-lit': lit.has(button) || undefined, 'data-used': used.has(button) || undefined })
  return (
    <svg viewBox="0 0 320 212" className="pad-picture pad-arcade" aria-hidden>
      <rect className="pad-shell" x="6" y="16" width="308" height="180" rx="22" />
      <circle className="pad-plate" cx="70" cy="106" r="34" />
      {(['up', 'right', 'down', 'left'] as const).map((way) => {
        const [x, y, turn] = WAYS[way]
        return (
          <g key={way} {...spot(way)}>
            <path d="M-8 5 0-6 8 5Z" transform={`translate(${x} ${y}) rotate(${turn})`} />
          </g>
        )
      })}
      <path className="pad-lever" d={`M70 106L${at.x} ${at.y}`} />
      <circle className="pad-ball" cx={at.x} cy={at.y} r="21" />
      <circle className="pad-shine" cx={at.x - 7} cy={at.y - 8} r="5" />
      {(kind === 'joystick' ? COUNTED : KNOWN).map((button, place) => (
        <g key={button} {...spot(button)} data-row={place < 4 ? 1 : 2}>
          <circle cx={PLACES[place][0]} cy={PLACES[place][1]} r="17" />
          <circle className="pad-cap" cx={PLACES[place][0]} cy={PLACES[place][1]} r="12" />
          <text x={PLACES[place][0]} y={PLACES[place][1]} dy="0.36em">
            {nameOf(button, kind)}
          </text>
        </g>
      ))}
      {SMALL.map(([button, x]) => (
        <g key={button} {...spot(button)}>
          <circle cx={x} cy="40" r="7" />
        </g>
      ))}
    </svg>
  )
}
