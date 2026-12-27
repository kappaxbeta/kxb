'use client'

import { useState } from 'react'
import type { FrameProps } from '@kxb/xp'
import { freshSeed, PityHeist } from '@kxb/pity-heist'

/**
 * Pity Heist, wearing the platform's frame contract.
 *
 * The room is the crew: whoever is in it is in on it. A battle hides its own
 * lobby for a framed game, so `started: false` there means nobody is going to
 * blow a whistle; only `true` is acted on, and otherwise the game's cover is
 * where people wait and sort out who does what.
 */
export function PityHeistFrame({ host, topic, started }: FrameProps) {
  const [seed] = useState(freshSeed)
  return <PityHeist seed={seed} host={host} topic={topic} started={started === true} />
}
