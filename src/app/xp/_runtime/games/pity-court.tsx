'use client'

import { useState } from 'react'
import type { FrameProps } from '@kxb/xp'
import { freshSeed, PityCourt } from '@kxb/pity-court'

/**
 * Pity Court, wearing the platform's frame contract.
 *
 * The room is the court: whoever is in it is in it. A battle hides its own
 * lobby for a framed game, so `started: false` there means nobody is going to
 * blow a whistle; only `true` is acted on, and otherwise the game's cover is
 * where people wait for a third.
 */
export function PityCourtFrame({ host, topic, started }: FrameProps) {
  const [seed] = useState(freshSeed)
  return <PityCourt seed={seed} host={host} topic={topic} started={started === true} />
}
