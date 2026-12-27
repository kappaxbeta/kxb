import { useId } from 'react'
import styles from './gavel.module.css'

/** Comes down three times when a case is called, in time with the noise it makes (../play/sound). */
export function Gavel({ className }: { className?: string }) {
  // Its own names for its own paint: with two of these on a page, the one that is hidden would otherwise take the colour out of the other.
  const id = useId().replace(/\W/g, '')
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-wood`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffd84a" />
          <stop offset="0.5" stopColor="#ff7ac6" />
          <stop offset="1" stopColor="#b044e0" />
        </linearGradient>
      </defs>
      <ellipse cx="46" cy="104" rx="42" ry="11" fill="#12063a" />
      <ellipse cx="46" cy="98" rx="42" ry="11" fill="#8a2bd6" stroke="#5ce1ff" strokeWidth="3" />
      <g className={styles.swing}>
        <path d="M58 60l92 26a6 6 0 0 1 -3 12l-92 -27z" fill="#fff" stroke="#12063a" strokeWidth="3" />
        <g transform="rotate(15 46 62)">
          <rect x="22" y="34" width="48" height="54" rx="5" fill={`url(#${id}-wood)`} stroke="#12063a" strokeWidth="3" />
          <rect x="17" y="30" width="58" height="13" rx="5" fill="#fff" stroke="#12063a" strokeWidth="3" />
          <rect x="17" y="79" width="58" height="13" rx="5" fill="#fff" stroke="#12063a" strokeWidth="3" />
        </g>
      </g>
    </svg>
  )
}
