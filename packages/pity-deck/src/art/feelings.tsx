/**
 * The face everybody in this game has: two eyes, two brows and a mouth.
 *
 * One face and not nine, because the joke is that a vending machine and the
 * sun feel exactly the same thing about you. `mood` is all that moves.
 */
export type Mood =
  /** Minding its business. */
  | 'calm'
  /** About to hit you, or just did. */
  | 'cross'
  /** Hit, or nearly beaten. */
  | 'hurt'
  /** It beat you and it feels terrible. */
  | 'sorry'

const BROWS: Record<Mood, string> = {
  calm: 'M-22-17h12M10-17h12',
  cross: 'M-23-20l14 6M23-20l-14 6',
  hurt: 'M-23-15l13-5M23-15l-13-5',
  sorry: 'M-24-14l14-9M24-14l-14-9',
}
const MOUTHS: Record<Mood, string> = {
  calm: 'M-6 13h12',
  cross: 'M-8 15c5-4 11-4 16 0',
  hurt: 'M-8 14l4-3 4 3 4-3 4 3',
  sorry: 'M-9 17c4-8 14-8 18 0',
}

interface Props {
  x: number
  y: number
  size?: number
  mood: Mood
  ink?: string
  /** False for whoever has a beak: they draw their own, or they have two. */
  mouth?: boolean
}

export function Feelings({ x, y, size = 1, mood, ink = '#1c0f3d', mouth = true }: Props) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`} stroke={ink} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={BROWS[mood]} />
      {mood === 'hurt' ? (
        <path d="M-20-5l8 5-8 5M20-5l-8 5 8 5" />
      ) : (
        <g stroke="none" fill={ink}>
          <ellipse cx={-16} cy={0} rx={5.4} ry={7} />
          <ellipse cx={16} cy={0} rx={5.4} ry={7} />
          <circle cx={-18} cy={-3} r={2.1} fill="#fff" />
          <circle cx={14} cy={-3} r={2.1} fill="#fff" />
        </g>
      )}
      {mouth && <path d={MOUTHS[mood]} />}
      {mood === 'sorry' && <path stroke="none" fill="#74e3ff" d="M22 8c6 9 6 14 0 14s-6-5 0-14z" />}
    </g>
  )
}
