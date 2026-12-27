'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import type * as THREE from 'three'
import type { Cue } from '../rules'
import { tick } from '../net'
import { makeBlasts } from './blasts'
import { aimCamera, feel } from './camera'
import { makeCover } from './cover'
import { makeField } from './field'
import { makeFighters } from './fighters'
import { makeGround } from './ground'
import { makeHand } from './hand'
import { Lens } from './lens'
import { makePads } from './pads'
import { time } from './palette'
import { makeSky } from './sky'
import { makeSparks } from './sparks'
import type { Piece, Stage } from './stage'
import { makeStands } from './stands'
import { makeTracers } from './tracers'

/**
 * Everything inside the canvas, and the one place the game's clock is wound.
 *
 * Each frame, in this order and before anything draws: whoever is at the
 * controls says what they want (`before`), the match takes its step, the
 * camera feels what happened and moves. Then every picture (./stage's `Piece`)
 * looks at the same finished instant. The pictures are plain three.js with a
 * function to call each frame; React's part is to make them, and to make them
 * again when there is a different island.
 */

// Fixed lists in a fixed order, so a place in one is as good a key as any - and unlike a
// function's name, it survives being minified.
const OF_THE_ISLAND = [makeSky, makeGround, makeCover, makeField, makePads, makeStands]
const OF_THE_FIGHT = [makeFighters, makeTracers, makeBlasts, makeSparks, makeHand]

function Shown({ make, stage }: { make: () => Piece; stage: Stage }) {
  const [piece] = useState(make)
  useFrame(({ camera }, dt) => piece.update?.(stage, Math.min(dt, 0.05), camera as THREE.PerspectiveCamera))
  useEffect(() => () => piece.dispose(), [piece])
  return <primitive object={piece.object} />
}

function advance(
  stage: Stage,
  camera: THREE.PerspectiveCamera,
  seconds: number,
  before: ((stage: Stage, dt: number) => void) | undefined,
  after: ((cues: readonly Cue[]) => void) | undefined,
): void {
  const dt = Math.min(seconds, 0.05)
  if (!stage.session.paused) time.value += dt
  before?.(stage, dt)
  stage.cues = tick(stage.session, seconds)
  feel(stage, dt)
  aimCamera(stage, camera, dt)
  after?.(stage.cues)
}

export function Scene({
  stage,
  before,
  after,
}: {
  stage: Stage
  /** Runs first in the frame: hands to drive. Absent for the shop window, where nobody is playing. */
  before?: (stage: Stage, dt: number) => void
  /** Runs once the match has moved, with what happened: noise and words. */
  after?: (cues: readonly Cue[]) => void
}) {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera
  const [island, setIsland] = useState(stage.session.match.island)

  useFrame((_, seconds) => {
    advance(stage, camera, seconds, before, after)
    if (stage.session.match.island !== island) setIsland(stage.session.match.island)
  }, -1)

  return (
    <>
      <group key={island.seed}>
        {OF_THE_ISLAND.map((make, index) => (
          <Shown key={index} make={() => make(island)} stage={stage} />
        ))}
      </group>
      {OF_THE_FIGHT.map((make, index) => (
        <Shown key={index} make={make} stage={stage} />
      ))}
      <Lens stage={stage} />
    </>
  )
}
