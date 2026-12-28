import { HABIT_FACTS, type Habit } from '../rules'
import { HABIT_COLOURS } from '../scene'
import { t } from '../german'

/** One of your ghosts, small: the same shape as on the floor, and what it holds or does with its face says which. */
const FACES: Record<Habit, { face: string; round?: string }> = {
  hugger: { face: 'M9 13q2 2 4 0M19 13q2 2 4 0M12 18q4 4 8 0', round: 'M5 20q-4-3-3-7M27 20q4-3 3-7' },
  pointer: { face: 'M11 12v3M21 12v3M13 19h6', round: 'M27 17l4-4M27 12h4.500v4.500' },
  runner: { face: 'M10 13l4 1M18 14l4-1M13 19h7', round: 'M1 12h3M0 17h4M1 22h3' },
  screamer: { face: 'M9 11l4 2M23 11l-4 2M13 17h6v5h-6z', round: 'M2 8l3 2M30 8l-3 2M1 14h3M31 14h-3' },
  standin: { face: 'M10 14h4M18 14h4M13 20q3-2 6 0', round: 'M2 12v12M30 12v12' },
  trainee: { face: 'M11 13v2M21 13v2M13 19h5M16 23v5M14 24l2-2 2 2' },
  sleeper: { face: 'M9 14q2 2 4 0M19 14q2 2 4 0M15 19h2', round: 'M26 2h5l-5 6h5' },
}

export function GhostFace({ habit, className }: { habit: Habit; className?: string }) {
  return (
    <svg className={className} viewBox="-1 0 34 34" role="img" aria-label={t.any(HABIT_FACTS[habit].name)}>
      <path d="M6 31V14a10 10 0 0 1 20 0v17l-3.3-3-3.4 3-3.3-3-3.3 3-3.4-3z" fill={HABIT_COLOURS[habit]} stroke="#fff" strokeWidth="1" />
      <path d="M8 8q8-9 16 0z" fill="#fff" opacity="0.7" />
      <g fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={FACES[habit].face} stroke="#1a0b4d" />
        {/* Outside the ghost it is on the dark, so it is light. */}
        {FACES[habit].round && <path d={FACES[habit].round} stroke="#fff" />}
      </g>
    </svg>
  )
}
