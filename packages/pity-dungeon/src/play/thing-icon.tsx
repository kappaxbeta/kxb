import { THINGS, type Thing } from '../rules'
import { t } from '../german'

/** What you carry, drawn in five colours on a square the size of a sticker. */
const ICONS: Record<Thing, React.ReactNode> = {
  soup: (
    <>
      <path d="M4 15h24q-1 12-12 12T4 15z" fill="#ff4fb4" />
      <path d="M10 11q-2-3 0-6M16 11q-2-3 0-6M22 11q-2-3 0-6" stroke="#fff" strokeWidth="2" fill="none" />
    </>
  ),
  soda: (
    <>
      <path d="M9 7h14v20H9z" fill="#ff3b6b" />
      <path d="M9 7l2-3h10l2 3z" fill="#cfd8ff" />
      <path d="M16 22l-5-5q0-4 3-3l2 2 2-2q3-1 3 3z" fill="#fff" />
    </>
  ),
  tape: (
    <>
      <circle cx="14" cy="16" r="10" fill="#ffd45c" />
      <circle cx="14" cy="16" r="4.5" fill="#1a0b4d" />
      <path d="M14 26h14l-2-2 2-2-2-2h-6z" fill="#ffd45c" />
    </>
  ),
  straw: (
    <>
      <path d="M7 28L19 9l7-3" stroke="#fff" strokeWidth="5" fill="none" />
      <path d="M7 28L19 9l7-3" stroke="#ff4fb4" strokeWidth="5" strokeDasharray="4 4" fill="none" />
    </>
  ),
  skates: (
    <>
      <path d="M8 4h9v10l9 3v5H8z" fill="#35e6ff" />
      <path d="M8 9h9" stroke="#fff" strokeWidth="2" />
      <circle cx="12" cy="26" r="3.4" fill="#ff4fb4" />
      <circle cx="22" cy="26" r="3.4" fill="#ff4fb4" />
    </>
  ),
  wrap: (
    <>
      <path d="M4 6h24v20H4z" fill="#9adfff" opacity="0.6" />
      {[8, 16, 24].map((x) => [10.5, 16, 21.5].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.5" fill="#fff" />))}
    </>
  ),
  cola: (
    <>
      <path d="M8 9h16l-2 19H10z" fill="#5c2a1a" />
      <path d="M8 9h16l-.6 5H8.6z" fill="#f3e9f7" />
      <path d="M17 9l3-7" stroke="#ff4fb4" strokeWidth="2.5" />
    </>
  ),
  mat: (
    <>
      <path d="M3 11h26v12H3z" fill="#ff9d76" />
      <path d="M7 14l2 6 2-4 2 4 2-6M18 14v6h3M24 14v6" stroke="#1a0b4d" strokeWidth="1.8" fill="none" />
    </>
  ),
  shades: (
    <>
      <path d="M2 11h28v3l-2 8h-9l-2-6h-2l-2 6H4l-2-8z" fill="#1a0b4d" stroke="#fff" />
      <path d="M6 14l4 5M21 14l4 5" stroke="#35e6ff" strokeWidth="2.5" />
    </>
  ),
  card: (
    <>
      <path d="M3 8h26v17H3z" fill="#f3e9f7" />
      {[8, 14, 20, 26].map((x) => (
        <circle key={x} cx={x - 1} cy="14" r="2" fill="#9a6bff" />
      ))}
      <path d="M9 23l-3-3q0-2 2-1.500l1 1 1-1q2-.5 2 1.500z" fill="#ff3b6b" />
    </>
  ),
  mixtape: (
    <>
      <path d="M2 7h28v19H2z" fill="#9a6bff" />
      <path d="M6 10h20v7H6z" fill="#fff" />
      <circle cx="11" cy="20" r="3" fill="#1a0b4d" />
      <circle cx="21" cy="20" r="3" fill="#1a0b4d" />
    </>
  ),
  photo: (
    <>
      <path d="M4 3h24v26H4z" fill="#fff" />
      <path d="M7 6h18v15H7z" fill="#ff4fb4" />
      <path d="M9 21v-5a3 3 0 0 1 6 0v5zM17 21v-7a3 3 0 0 1 6 0v7z" fill="#cfefff" />
    </>
  ),
}

export function ThingIcon({ thing, className }: { thing: Thing; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" role="img" aria-label={t(THINGS[thing].name)}>
      {ICONS[thing]}
    </svg>
  )
}
