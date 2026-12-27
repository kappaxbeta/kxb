import { useId } from 'react'
import type { Dragon } from '../dragons'

/** A colour, as the egg it came out of: his skin, his belly, and spots like his wings. */
export function Egg({ dragon }: { dragon: Dragon }) {
  const id = useId()
  const [skin, belly, wings] = dragon.paint
  const shell = 'M20 3 C29 3 36 17 36 28 C36 38 29 45 20 45 C11 45 4 38 4 28 C4 17 11 3 20 3 Z'
  return (
    <svg viewBox="0 0 40 48" aria-hidden="true">
      <clipPath id={id}>
        <path d={shell} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width="40" height="48" fill={skin} />
        <path d="M0 33 L7 28 L13.5 33 L20 28 L26.5 33 L33 28 L40 33 V48 H0 Z" fill={belly} />
        <circle cx="13" cy="15" r="3.4" fill={wings} />
        <circle cx="25.5" cy="12.5" r="2.4" fill={wings} />
        <circle cx="28" cy="22" r="3" fill={wings} />
        <circle cx="17.5" cy="24" r="1.9" fill={wings} />
        <path d="M7 27 C7 16 12 7 18 6" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      <path d={shell} fill="none" stroke="#10241a" strokeWidth="2" />
    </svg>
  )
}
