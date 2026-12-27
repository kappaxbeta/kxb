import type { Card } from '../cases'

/** The picture on each sympathy card, all drawn with one fat line so they look like a set. */
const PICTURES: Record<Card, React.ReactNode> = {
  mum: (
    <>
      <circle cx="32" cy="24" r="12" fill="#ffd9b8" />
      <path d="M18 24q-2 -18 14 -18t14 18q-6 -8 -14 -8t-14 8z" fill="#b79bff" />
      <circle cx="32" cy="7" r="5" fill="#b79bff" />
      <path d="M12 58q2 -20 20 -20t20 20z" fill="#ff7ac6" />
      <path d="M27 25v1M37 25v1M28 30q4 3 8 0" />
    </>
  ),
  lawyer: (
    <>
      <rect x="8" y="22" width="48" height="32" rx="4" fill="#ffb84a" />
      <path d="M24 22v-6h16v6M8 36h48M29 33h6v7h-6z" />
    </>
  ),
  note: (
    <>
      <path d="M14 6h26l10 10v42H14z" fill="#fff" />
      <path d="M40 6v10h10M22 44h20M22 51h13" />
      <path d="M29 18h6v5h5v6h-5v5h-6v-5h-5v-6h5z" fill="#ff4f8b" />
    </>
  ),
  twice: (
    <>
      <path d="M6 10h32v20H22l-8 8v-8H6z" fill="#5ce1ff" />
      <path d="M26 34h32v18h-6v8l-9 -8H26z" fill="#ffd84a" />
      <path d="M14 20h16M34 43h16" />
    </>
  ),
  tissues: (
    <>
      <path d="M20 32q2 -10 8 -12q-2 -10 6 -16q0 8 8 12q4 8 2 16z" fill="#fff" />
      <path d="M8 32h48v24H8z" fill="#5ce1ff" />
      <path d="M20 32h24M16 44q4 -5 8 0t8 0t8 0t8 0" />
    </>
  ),
  damages: (
    <>
      <path d="M32 56Q6 38 8 22q3 -14 14 -12q7 1 10 9q3 -8 10 -9q11 -2 14 12q2 16 -24 34z" fill="#ff4f8b" />
      <path d="M32 19l-6 11 10 5 -6 10" stroke="#fff" />
      <path d="M46 46h14M53 39v14" stroke="#ffd84a" strokeWidth="6" />
    </>
  ),
  gag: (
    <>
      <path d="M18 34V16a4 4 0 0 1 8 0V10a4 4 0 0 1 8 0v4a4 4 0 0 1 8 0v6a4 4 0 0 1 8 0v20q0 18 -16 18q-12 0 -18 -10l-8 -12q2 -6 10 -2z" fill="#ffd84a" />
      <path d="M26 16v14M34 14v16M42 20v10" />
    </>
  ),
}

export function Emblem({ card }: { card: Card }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <g fill="none" stroke="#1a0b4d" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        {PICTURES[card]}
      </g>
    </svg>
  )
}
