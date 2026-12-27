import { nameOf, type Button, type Kind } from '@kxb/gamepad'

/**
 * Where everything is, on the pad in your hands.
 *
 * The browser numbers buttons by place, so one drawing is true for every pad it
 * knows; only what is printed on them changes. For a stick there is
 * ./arcade-picture.
 */
type Spot = { x: number; y: number; r?: number; w?: number }

const SPOTS: Record<Button, Spot> = {
  lt: { x: 74, y: 15, w: 46 }, lb: { x: 74, y: 35, w: 56 },
  rt: { x: 246, y: 15, w: 46 }, rb: { x: 246, y: 35, w: 56 },
  y: { x: 238, y: 68, r: 11 }, x: { x: 214, y: 90, r: 11 }, b: { x: 262, y: 90, r: 11 }, a: { x: 238, y: 112, r: 11 },
  back: { x: 136, y: 76, w: 26 }, start: { x: 184, y: 76, w: 26 },
  ls: { x: 80, y: 88, r: 18 }, rs: { x: 200, y: 142, r: 18 },
  up: { x: 120, y: 126, r: 9 }, down: { x: 120, y: 160, r: 9 }, left: { x: 103, y: 143, r: 9 }, right: { x: 137, y: 143, r: 9 },
}
/** Too long to print on the button itself. The list says them in full. */
const SHORT: Partial<Record<Button, string>> = { back: '', start: '' }

export function PadPicture({ kind, lit, used }: { kind: Kind; lit: ReadonlySet<Button>; used: ReadonlySet<Button> }) {
  return (
    <svg viewBox="0 0 320 212" className="pad-picture" aria-hidden>
      <path
        className="pad-shell"
        d="M92 46h136c34 0 54 16 62 52l12 60c5 27-6 44-23 44-16 0-25-10-36-26l-12-14H89l-12 14c-11 16-20 26-36 26-17 0-28-17-23-44l12-60c8-36 28-52 62-52Z"
      />
      {(Object.entries(SPOTS) as [Button, Spot][]).map(([button, spot]) => (
        <g key={button} className="pad-spot" data-lit={lit.has(button) || undefined} data-used={used.has(button) || undefined}>
          {spot.w ? (
            <rect x={spot.x - spot.w / 2} y={spot.y - 8} width={spot.w} height={16} rx={8} />
          ) : (
            <circle cx={spot.x} cy={spot.y} r={spot.r} />
          )}
          <text x={spot.x} y={spot.y} dy="0.36em">
            {SHORT[button] ?? nameOf(button, kind)}
          </text>
        </g>
      ))}
    </svg>
  )
}
