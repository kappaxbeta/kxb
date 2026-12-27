import type { ReactNode } from 'react'
import { CROWD_EMBLEMS } from './emblems/crowd'
import { HEARTBROKEN_EMBLEMS } from './emblems/heartbroken'
import { PLAIN_EMBLEMS } from './emblems/plain'
import { SORRY_EMBLEMS } from './emblems/sorry'
import { SO_SORRY_EMBLEMS } from './emblems/so-sorry'
import { STARTER_EMBLEMS } from './emblems/starter'
import { INK } from './ink'

/** The picture on every card, by card id. Drawn on 120 by 80, one dark outline round everything. */
export const EMBLEMS: Record<string, ReactNode> = {
  ...STARTER_EMBLEMS,
  ...PLAIN_EMBLEMS,
  ...SORRY_EMBLEMS,
  ...SO_SORRY_EMBLEMS,
  ...HEARTBROKEN_EMBLEMS,
  ...CROWD_EMBLEMS,
}

export function Emblem({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <g stroke={INK.line} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" fill="none">
        {EMBLEMS[id]}
      </g>
    </svg>
  )
}
