'use client'

import { useState } from 'react'
import type { FrameProps } from '@kxb/xp'
import { freshSeed, PityRacer } from '@kxb/pity-racer'

/**
 * Pity Racer, wearing the platform's frame contract.
 *
 * Pity Shooter's two decisions again, for the same reasons. A host with an
 * arbiter is a host with a room behind it, and without one this is a race
 * against bots and no line is opened. And only `started: true` is acted on: a
 * battle hides its own lobby for a framed game, so otherwise the game's cover
 * is the lobby.
 */
export function PityRacerFrame({ host, topic, started }: FrameProps) {
  const [seed] = useState(freshSeed)
  return <PityRacer seed={seed} host={host.arbiter ? host : null} topic={topic} ownsAddress={false} started={started === true} />
}
