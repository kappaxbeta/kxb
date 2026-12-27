import { Feelings, type Mood } from '../feelings'
import { PAINT } from '../ink'

/** A cassette, B side up, with its tape coming out. */
export function Cassette({ mood }: { mood: Mood }) {
  return (
    <>
      <path strokeWidth={7} d="M70 164c-20 24-46 18-44 2s26-8 20 8M130 164c14 26 48 24 48 6s-26-10-20 6" />
      <path stroke="#a983ff" strokeWidth={2.4} d="M70 164c-20 24-46 18-44 2s26-8 20 8M130 164c14 26 48 24 48 6s-26-10-20 6" />
      <path fill={PAINT.violet} d="M22 40h156c5 0 8 3 8 8v108c0 5-3 8-8 8H22c-5 0-8-3-8-8V48c0-5 3-8 8-8z" />
      <path fill={PAINT.pearl} d="M28 52h144v74H28z" />
      <path fill={PAINT.sunset} d="M28 52h144v18H28z" />
      <path strokeWidth={2.6} d="M40 61h64" />
      <path strokeWidth={4} d="M156 57h6c4 0 4 5 0 5h-6zM156 62h7" />
      <path fill={PAINT.dark} d="M44 82h112c8 0 8 34 0 34H44c-8 0-8-34 0-34z" />
      <circle cx="60" cy="99" r="12" fill={PAINT.pink} />
      <circle cx="140" cy="99" r="12" fill={PAINT.pink} />
      <path strokeWidth={3} d="M60 92v14M53 99h14M140 92v14M133 99h14" />
      <Feelings x={100} y={98} size={0.8} mood={mood} ink="#f7efff" />
      <path fill={PAINT.chrome} d="M56 164l8-28h72l8 28z" />
      <path strokeWidth={5} d="M78 152h.1M100 152h.1M122 152h.1" />
    </>
  )
}

/** One error in front of all the others. */
export function Dialog({ mood }: { mood: Mood }) {
  return (
    <>
      {[3, 2, 1].map((back) => (
        <g key={back} transform={`translate(${back * 13 - 10} ${26 - back * 15})`}>
          <path fill={PAINT.pearl} d="M18 46h140v108H18z" />
          <path fill={PAINT.violet} d="M18 46h140v18H18z" />
        </g>
      ))}
      <g transform="translate(-6 22)">
        <path fill={PAINT.pearl} d="M16 46h144v114H16z" />
        <path fill={PAINT.pink} d="M16 46h144v20H16z" />
        <path fill={PAINT.pearl} d="M140 50h14v12h-14z" strokeWidth={2.4} />
        <path strokeWidth={2.6} d="M144 53l6 6M150 53l-6 6M26 56h44" />
        <path fill={PAINT.gold} d="M52 72l34 54H18z" transform="translate(2 4)" />
        <path strokeWidth={6} d="M54 94v14M54 119v.1" />
        <Feelings x={120} y={98} size={0.88} mood={mood} />
        <path fill={PAINT.aqua} d="M62 134h52v18H62z" />
        <path strokeWidth={3} d="M80 143c0-6 7-6 7 0s-7 6-7 0M93 138v10M99 138l-5 5 5 5" />
      </g>
    </>
  )
}

/** The sun itself, slats and all. It is missing from the sky while it is here. */
export function Sun({ mood }: { mood: Mood }) {
  return (
    <>
      <g stroke="#ffe29a" strokeWidth={5}>
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d="M100 4v11" transform={`rotate(${i * 22.5} 100 100)`} />
        ))}
      </g>
      <circle cx="100" cy="100" r="78" fill={PAINT.sunset} />
      <clipPath id="pd-sun-disc">
        <circle cx="100" cy="100" r="76" />
      </clipPath>
      <g clipPath="url(#pd-sun-disc)" stroke="none" fill="#2a1157">
        <path d="M0 126h200v3H0zM0 138h200v5H0zM0 152h200v7H0zM0 168h200v10H0z" />
      </g>
      <Feelings x={100} y={92} size={1.5} mood={mood} />
    </>
  )
}
