import { Feelings, type Mood } from '../feelings'
import { PAINT } from '../ink'

/** An answering machine with the phone still on it. */
export function Answerphone({ mood }: { mood: Mood }) {
  return (
    <>
      <path fill={PAINT.dark} d="M24 60c0-34 152-34 152 0v18c0 8-38 8-38 0V66H62v12c0 8-38 8-38 0z" />
      <path stroke="#ff9bd0" strokeWidth={2.4} d="M44 48c30-10 82-10 112 0" />
      <path fill={PAINT.aqua} d="M36 84h128l16 94H20z" />
      <path fill={PAINT.pearl} d="M50 94h100l5 46H45z" />
      <Feelings x={100} y={116} size={0.96} mood={mood} />
      <path fill={PAINT.dark} d="M42 148h56v20H39z" />
      <path stroke="#ff3ea5" strokeWidth={3} d="M50 154l8 0M50 162h14M72 154v9M82 154h9v9h-9" />
      <circle cx="116" cy="158" r="8" fill={PAINT.pink} />
      <circle cx="137" cy="158" r="8" fill={PAINT.gold} />
      <circle cx="158" cy="158" r="8" fill={PAINT.mint} />
      <path strokeWidth={4} d="M180 150c16-4 14-26 2-28s-12 18 2 18 14-30 0-34" />
    </>
  )
}

/** The dolphin's mouth, which runs along the beak and turns at the corner. */
const BEAK: Record<Mood, string> = {
  calm: 'M189 80c-9 2-19 1-27-5',
  cross: 'M189 80c-10-3-20-1-26 5',
  hurt: 'M189 80l-6-2-5 4-5-4-5 4-5-3',
  sorry: 'M189 81c-7-6-19-6-27 4',
}

/** The dolphin off the poster, in mid-leap, over a ring of water. */
export function Dolphin({ mood }: { mood: Mood }) {
  return (
    <>
      <path fill={PAINT.violet} d="M20 176c0-14 160-14 160 0s-160 14-160 0z" />
      <path stroke="#8dffd8" strokeWidth={2.6} d="M48 176c14-6 90-6 104 0" />
      {/* Body and flukes in one outline: a tail drawn on its own reads as one that fell off. */}
      <path fill={PAINT.aqua} d="M41 134C44 86 74 40 122 38c26-1 40 14 44 30l24 8c6 3 4 10-3 11l-27 2c-8 14-20 20-34 22C92 116 67 126 53 139C63 140 73 147 78 159C66 154 54 154 46 159C36 150 22 148 7 152C13 139 27 133 41 134z" />
      <path fill={PAINT.pearl} d="M60 137C70 112 96 99 128 98c14-1 24-4 32-9-8 14-20 20-34 22C98 115 76 123 60 137z" strokeWidth={2.4} />
      <path fill={PAINT.aqua} d="M92 46c-8-12-20-18-32-18 6 10 8 22 8 36z" />
      <path fill={PAINT.aqua} d="M106 106c0 16 8 28 22 34 2-14 0-26-6-37z" />
      <path strokeWidth={2.8} d={BEAK[mood]} />
      <Feelings x={136} y={66} size={0.74} mood={mood} mouth={false} />
      <path fill={PAINT.pearl} d="M24 60l5-8 5 8-5 6zM180 128l4-7 4 7-4 5zM170 26l4-7 4 7-4 5z" strokeWidth={2.2} />
    </>
  )
}

/** A mouse pointer the size of a door, with a window it has already dragged. */
export function Cursor({ mood }: { mood: Mood }) {
  return (
    <>
      <path fill={PAINT.pearl} d="M106 26h84v64h-84z" />
      <path fill={PAINT.sunset} d="M106 26h84v15h-84z" />
      <path strokeWidth={3} d="M174 30l7 7M181 30l-7 7" />
      <path d="M116 54h50M116 64h36" strokeWidth={2.6} />
      <path fill={PAINT.dark} d="M42 24l106 98-44 4 24 48-28 14-23-48-35 28z" transform="translate(6 5)" />
      <path fill={PAINT.pearl} d="M42 14v148l35-28 23 48 28-14-24-48 44-4z" />
      <path stroke="#ff6fbf" strokeWidth={2.6} d="M50 34v110M50 34l74 74" opacity=".7" />
      <Feelings x={77} y={100} size={0.82} mood={mood} />
      <path fill={PAINT.gold} d="M150 142h30v6l-11 13 11 13v6h-30v-6l11-13-11-13z" />
      <path d="M156 176h18" />
    </>
  )
}
