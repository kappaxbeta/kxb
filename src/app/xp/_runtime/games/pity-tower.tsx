'use client'

import { useState } from 'react'
import type { FrameProps } from '@kxb/xp'
import { freshSeed, PityTower } from '@kxb/pity-tower'

/**
 * Pity Tower, wearing the platform's frame contract.
 *
 * Pity Racer's two decisions again, for the same reasons. A host with an
 * arbiter is a host with a room behind it, and without one the computer has the
 * other chair and no line is opened. And only `started: true` is acted on: a
 * battle hides its own lobby for a framed game, so otherwise the game's cover
 * is the lobby.
 */
export function PityTowerFrame({ host, topic, started }: FrameProps) {
  const [seed] = useState(freshSeed)
  return <PityTower seed={seed} host={host.arbiter ? host : null} topic={topic} started={started === true} />
}
