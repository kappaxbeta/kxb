import { useId } from 'react'
import { t } from '../german'
import styles from './judge.module.css'

/**
 * The judge: a marble bust in a wig and sunglasses, because the court could
 * not afford a whole statue.
 *
 * Marble has one face, so what the judge feels is in the mouth, the eyebrows
 * and whether there is a tear under the glasses.
 */
export type Temper = 'stern' | 'sorry' | 'glad'
const MOUTH: Record<Temper, string> = { stern: 'M101 150h38', sorry: 'M103 155q17 -13 34 0', glad: 'M99 146q21 19 42 0' }
const BROWS: Record<Temper, string> = { stern: 'M78 90l30 6M162 90l-30 6', sorry: 'M78 97l30 -9M162 97l-30 -9', glad: 'M78 90q15 -8 30 0M162 90q-15 -8 -30 0' }

/** The wig, one curl at a time: a side of it, from the top down. */
const CURLS = [[82, 38, 15], [68, 56, 15], [60, 78, 15], [57, 101, 15], [57, 124, 15], [60, 147, 15], [66, 168, 13]] as const

export function Judge({ temper = 'stern', className }: { temper?: Temper; className?: string }) {
  // Its own names for its own paint: with two of these on a page, the one that is hidden would otherwise take the colour out of the other.
  const id = useId().replace(/\W/g, '')
  return (
    <svg viewBox="0 0 240 250" className={className} role="img" aria-label={t('The judge')}>
      <defs>
        <linearGradient id={`${id}-marble`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.5" stopColor="#ecdcff" />
          <stop offset="1" stopColor="#a98be6" />
        </linearGradient>
        <linearGradient id={`${id}-robe`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5b2bb8" />
          <stop offset="1" stopColor="#1d0b4f" />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#1a0b4d" />
          <stop offset="0.45" stopColor="#8a2bd6" />
          <stop offset="0.75" stopColor="#ff4fa3" />
          <stop offset="1" stopColor="#ffd84a" />
        </linearGradient>
        <linearGradient id={`${id}-curl`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#ffb3dd" />
        </linearGradient>
      </defs>

      <path d="M18 250q4 -52 58 -62h88q54 10 58 62z" fill={`url(#${id}-robe)`} stroke="#ff5fc0" strokeWidth="3" />
      <path d="M98 160h44v36q-22 16 -44 0z" fill="#b89aec" />
      <path d="M99 192l21 14 21 -14 9 40 -16 12 -14 -10 -14 10 -16 -12z" fill="#fff" />
      <path d="M120 206v28M108 202l-4 30M132 202l4 30" stroke="#c9b2f2" strokeWidth="2.5" />

      <g className={styles.head}>
        <path d="M120 30q46 0 48 54q1 32 -8 54q-12 34 -40 36q-28 -2 -40 -36q-9 -22 -8 -54q2 -54 48 -54z" fill={`url(#${id}-marble)`} />
        <path d="M160 70q8 40 -6 74q-10 24 -34 30q34 0 44 -36q8 -34 -4 -68z" fill="#8f6fd8" opacity="0.45" />
        {/* Marble that has been about. */}
        <path d="M92 60l8 10 -3 9 7 8M146 160l-6 -8 3 -6" fill="none" stroke="#a98be6" strokeWidth="1.8" />
        <path d="M120 104l-8 28q8 6 17 0" fill="none" stroke="#8f6fd8" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d={MOUTH[temper]} fill="none" stroke="#5a3aa8" strokeWidth="5" strokeLinecap="round" />
        <path d={BROWS[temper]} fill="none" stroke="#8f6fd8" strokeWidth="5" strokeLinecap="round" />
        <path d="M72 100h96v5l-5 1q-1 25 -22 25q-17 0 -19 -22h-4q-2 22 -19 22q-21 0 -22 -25l-5 -1z" fill={`url(#${id}-glass)`} stroke="#12063a" strokeWidth="3" strokeLinejoin="round" />
        <path d="M82 108l10 0 -8 14zM128 108l14 0 -11 16z" fill="#fff" opacity="0.55" />
        {temper === 'sorry' && <path className={styles.tear} d="M92 134q9 13 0 19q-9 -6 0 -19z" fill="#5ce1ff" stroke="#fff" strokeWidth="1.5" />}
        {[1, -1].map((side) => (
          <g key={side} transform={side === 1 ? undefined : 'translate(240 0) scale(-1 1)'}>
            {CURLS.map(([x, y, r]) => (
              <g key={y}>
                <circle cx={x} cy={y} r={r} fill={`url(#${id}-curl)`} stroke="#c184d8" strokeWidth="2" />
                <path d={`M${x - r * 0.45} ${y + 1}a${r * 0.45} ${r * 0.45} 0 1 1 ${r * 0.5} ${r * 0.42}`} fill="none" stroke="#d796dc" strokeWidth="2.5" strokeLinecap="round" />
              </g>
            ))}
          </g>
        ))}
        <path d="M84 40q36 -32 72 0q-12 14 -36 13q-24 1 -36 -13z" fill={`url(#${id}-curl)`} stroke="#c184d8" strokeWidth="2" />
        <path d="M120 22v30M104 25q-4 12 0 25M136 25q4 12 0 25" fill="none" stroke="#d796dc" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  )
}
