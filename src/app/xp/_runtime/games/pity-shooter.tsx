'use client'

import { useState } from 'react'
import type { FrameProps } from '@kxb/xp'
import { freshSeed, PityShooter } from '@kxb/pity-shooter'

/**
 * Pity Shooter, wearing the platform's frame contract.
 *
 * The one Pity game that takes most of what the frame offers: a room is people
 * to shoot at. Two things are decided here because only this side can see them.
 *
 * Whether there *is* a room: a host with an arbiter is a host with an instance
 * to be the arbiter of (`realtimeHost`), and without one this is a game against
 * bots, so no line is opened at all - not even the local host's between tabs.
 *
 * And who blows the whistle. A battle hides its own lobby for a framed game, so
 * `started: false` there means nobody is going to; only `true` is acted on, and
 * otherwise the game's cover is the lobby.
 */
export function PityShooterFrame({ host, topic, started, match }: FrameProps) {
  const [seed] = useState(freshSeed)
  const [settings] = useState(() => ({
    ...(match.timeLimit ? { time: match.timeLimit } : {}),
    ...(match.scoreLimit ? { target: match.scoreLimit } : {}),
  }))
  return (
    <PityShooter
      seed={seed}
      settings={settings}
      host={host.arbiter ? host : null}
      topic={topic}
      ownsAddress={false}
      started={started === true}
    />
  )
}
