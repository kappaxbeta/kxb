'use client'

import { useFrame } from '@react-three/fiber'
import { useState } from 'react'
import { resting } from '@kxb/gamepad'
import { autopilot } from './autopilot'
import { Backdrop } from './backdrop'
import { Bloom } from './bloom'
import { CameraRig, type Look } from './camera-rig'
import { Climber } from './climber'
import { King } from './king'
import { neonTime } from './palette'
import { RingsView } from './rings-view'
import type { Buttons } from './runner'
import { drainCues, restart, tick, type Session } from './session'
import type { Sounds } from './sound'
import { Sparks } from './sparks'
import { Structure } from './structure'
import { Treasures } from './treasures'

/**
 * Everything inside the canvas: the round's clock, and every picture of it.
 *
 * Shared by the game (./pity-king) and the shop window (./preview), which is
 * the same scene with nobody at the controls. In `cover` mode the autopilot
 * climbs and the camera circles; a demo round that ends - won or lost - just
 * starts again on the same towers.
 *
 * The girders are the one picture React rebuilds, so this keeps the tower that
 * is up in state and moves it when the session does.
 */

/** Everything that runs once a frame and draws nothing: clock, demo climber, the round, noise. */
function advance(
  session: Session,
  buttons: Buttons,
  seconds: number,
  delta: number,
  cover: boolean,
  noise: Sounds | null,
): boolean {
  neonTime.value = seconds
  const dt = resting() ? 0 : Math.min(delta, 1 / 20)
  if (cover && session.phase !== 'play' && session.phase !== 'gimme' && session.phaseTime > 1.4) {
    restart(session, session.seed)
  }
  const changed = tick(session, cover ? autopilot(session) : buttons, dt)
  const cues = drainCues(session)
  if (noise) for (const cue of cues) noise.cue(cue)
  return changed
}

export function Scene({
  session,
  buttons,
  cover,
  look,
  sounds,
  onChange,
}: {
  session: Session
  buttons: Buttons
  cover: boolean
  look: Look
  sounds?: React.RefObject<Sounds | null>
  onChange?: () => void
}) {
  const [shown, setShown] = useState(() => ({ seed: session.seed, index: session.towerIndex }))

  // Before everything that draws (priority -1), so every picture sees this frame's round.
  useFrame((state, delta) => {
    if (advance(session, buttons, state.clock.elapsedTime, delta, cover, sounds?.current ?? null)) onChange?.()
    if (session.seed !== shown.seed || session.towerIndex !== shown.index) {
      setShown({ seed: session.seed, index: session.towerIndex })
    }
  }, -1)

  const tower = session.towers[shown.index] ?? session.tower
  return (
    <>
      <Backdrop tint={tower.tint} />
      <Structure key={`${shown.seed}-${shown.index}`} tower={tower} />
      <King session={session} />
      <Treasures session={session} />
      <RingsView session={session} />
      <Climber session={session} />
      <Sparks session={session} />
      <CameraRig session={session} look={look} cover={cover} />
      <Bloom strength={0.28} />
    </>
  )
}
