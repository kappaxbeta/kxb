import { GOOD_COLOURS } from '../scene'
import type { Good } from '../sim'

/** The eight goods, drawn small enough to sit in a line of text. */
const SHAPES: Record<Good, React.ReactNode> = {
  gold: <path d="M8 1l6 4v6l-6 4-6-4V5z" />,
  wood: <path d="M1 4h12v3H1zM3 9h12v3H3z" />,
  stone: <path d="M3 13L1 8l4-6 6 1 4 6-3 5z" />,
  metal: <path d="M4 3h8l3 10H1z" />,
  grain: <path d="M7 15V8L3 6l1-3 3 2V1h2v4l3-2 1 3-4 2v7z" />,
  flour: <path d="M4 1h8l-1 3c3 3 4 11 1 11H4C1 15 2 7 5 4z" />,
  meals: <path d="M1 8h14c0 4-3 6-5 6H6C4 14 1 12 1 8zM5 6c0-2 2-2 2-4h2c0 2-2 2-2 4z" />,
  beer: <path d="M2 4h9v2h3v6h-3v3H2zM11 8v2h1V8zM2 1h9v2H2z" fillRule="evenodd" />,
}

export function GoodIcon({ good, size = 14 }: { good: Good; size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill={GOOD_COLOURS[good]} aria-hidden="true" style={{ flex: 'none', display: 'inline-block', verticalAlign: '-2px' }}>
      {SHAPES[good]}
    </svg>
  )
}
